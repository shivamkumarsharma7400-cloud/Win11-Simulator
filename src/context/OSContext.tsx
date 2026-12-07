import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACCENT_PRESETS,
  APP_CATALOG,
  DEFAULT_SETTINGS,
  INITIAL_FILESYSTEM,
  WALLPAPERS,
} from '../data/initialData';
import {
  AppId,
  ContextMenuState,
  FSItem,
  FSItemType,
  OSNotification,
  OSSettings,
  PowerState,
  SnapZone,
  WindowInstance,
  WindowPayload,
} from '../types/os';
import { playWinChime } from '../utils/sounds';

const STORAGE_KEYS = {
  settings: 'win11_sim_settings_v3',
  fs: 'win11_sim_fs_v2',
  installed: 'win11_sim_installed_v2',
};

interface ViewportMetrics {
  vw: number;
  vh: number;
  isPortraitDevice: boolean;
  isRotatedLandscape: boolean;
  stageScale: number;
  stageWidth: number;
  stageHeight: number;
}

interface OSContextValue {
  // Power & viewport / auto-landscape engine
  powerState: PowerState;
  setPowerState: (s: PowerState) => void;
  triggerRestart: () => void;
  viewport: ViewportMetrics;
  toStageCoords: (clientX: number, clientY: number) => { x: number; y: number };
  toClientCoords: (stageX: number, stageY: number) => { x: number; y: number };
  isCompactDesktop: boolean;
  isFullscreen: boolean;
  toggleFullscreen: () => void;

  // Settings
  settings: OSSettings;
  updateSettings: (partial: Partial<OSSettings>) => void;
  activeWallpaperUrl: string;
  activeWallpaperFallback: string;
  resetSimulator: () => void;

  // Installed Apps
  installedApps: AppId[];
  installApp: (appId: AppId) => void;
  uninstallApp: (appId: AppId) => void;

  // Windows
  windows: WindowInstance[];
  activeWindowId: string | null;
  openApp: (appId: AppId, payload?: WindowPayload) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  snapWindow: (id: string, zone: SnapZone) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, width: number, height: number, x?: number, y?: number) => void;
  updateWindowTitle: (id: string, title: string) => void;
  minimizeAllWindows: () => void;

  // Shell overlays
  startOpen: boolean;
  setStartOpen: React.Dispatch<React.SetStateAction<boolean>>;
  searchMode: boolean;
  setSearchMode: React.Dispatch<React.SetStateAction<boolean>>;
  openStartWithSearch: () => void;
  startContextOpen: boolean;
  setStartContextOpen: React.Dispatch<React.SetStateAction<boolean>>;
  quickSettingsOpen: boolean;
  setQuickSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  hiddenIconsOpen: boolean;
  setHiddenIconsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notifCenterOpen: boolean;
  setNotifCenterOpen: React.Dispatch<React.SetStateAction<boolean>>;
  widgetsOpen: boolean;
  setWidgetsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  taskViewOpen: boolean;
  setTaskViewOpen: React.Dispatch<React.SetStateAction<boolean>>;
  touchpadOpen: boolean;
  setTouchpadOpen: React.Dispatch<React.SetStateAction<boolean>>;
  runDialogOpen: boolean;
  setRunDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  contextMenu: ContextMenuState | null;
  setContextMenu: (cm: ContextMenuState | null) => void;
  closeAllOverlays: () => void;

  // Notifications
  notifications: OSNotification[];
  toast: OSNotification | null;
  pushNotification: (title: string, message: string, appId?: AppId) => void;
  clearNotifications: () => void;
  dismissToast: () => void;

  // Virtual File System
  fsItems: FSItem[];
  createFSItem: (parentId: string, name: string, type: FSItemType, content?: string, imageUrl?: string) => FSItem;
  updateFSItem: (id: string, updates: Partial<FSItem>) => void;
  moveToTrash: (id: string) => void;
  restoreFromTrash: (id: string) => void;
  deletePermanently: (id: string) => void;
  emptyTrash: () => void;
  openFSItem: (item: FSItem) => void;
  desktopRefreshTick: number;
  refreshDesktop: () => void;
}

const OSContext = createContext<OSContextValue | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [powerState, setPowerState] = useState<PowerState>('desktop');
  const [rawWinSize, setRawWinSize] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
    vh: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [settings, setSettings] = useState<OSSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<OSSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [fsItems, setFsItems] = useState<FSItem[]>(() => {
    const saved = loadFromStorage<FSItem[]>(STORAGE_KEYS.fs, INITIAL_FILESYSTEM);
    const existingIds = new Set(saved.map((i) => i.id));
    const missingDefaults = INITIAL_FILESYSTEM.filter((item) => !existingIds.has(item.id));
    const merged = missingDefaults.length > 0 ? [...saved, ...missingDefaults] : saved;
    // Ensure root-code lives cleanly under Local Disk (D:)
    return merged.map((item) =>
      item.id === 'root-code' && item.parentId === null ? { ...item, parentId: 'drive-d' } : item
    );
  });

  const [installedApps, setInstalledApps] = useState<AppId[]>(() => {
    const saved = loadFromStorage<AppId[]>(
      STORAGE_KEYS.installed,
      APP_CATALOG.filter((a) => a.preinstalled).map((a) => a.id)
    );
    return saved.includes('taskmgr') ? saved : [...saved, 'taskmgr'];
  });

  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const zCounterRef = useRef(20);

  // Shell overlays
  const [startOpen, setStartOpen] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [startContextOpen, setStartContextOpen] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [hiddenIconsOpen, setHiddenIconsOpen] = useState(false);
  const [notifCenterOpen, setNotifCenterOpen] = useState(false);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [taskViewOpen, setTaskViewOpen] = useState(false);
  const [touchpadOpen, setTouchpadOpen] = useState(false);
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [desktopRefreshTick, setDesktopRefreshTick] = useState(0);

  // Notifications
  const [notifications, setNotifications] = useState<OSNotification[]>([
    {
      id: 'welcome-notif',
      title: 'Windows 11 Pro',
      message: 'Landscape desktop active. Right-click Start for Win+X tools, or open Touchpad for cursor mode.',
      appId: 'settings',
      timestamp: Date.now() - 60000,
    },
  ]);
  const [toast, setToast] = useState<OSNotification | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Compute Automatic Landscape Viewport Metrics
  const viewport = useMemo<ViewportMetrics>(() => {
    const { vw, vh } = rawWinSize;
    const isPortraitDevice = vh > vw;
    const isRotatedLandscape = isPortraitDevice && settings.autoLandscape;
    const landscapeRawW = isRotatedLandscape ? vh : vw;
    const landscapeRawH = isRotatedLandscape ? vw : vh;

    // Ensure phone screens (height ~360-440px in landscape) get a crisp desktop-grade 600px logical height
    const minLogicalHeight = 600;
    const minLogicalWidth = 1024;
    let stageScale = 1;
    if (landscapeRawH < minLogicalHeight || landscapeRawW < minLogicalWidth) {
      stageScale = Math.min(landscapeRawH / minLogicalHeight, landscapeRawW / minLogicalWidth);
      // Keep readable floor
      stageScale = Math.max(0.52, Math.min(1, stageScale));
    }

    return {
      vw,
      vh,
      isPortraitDevice,
      isRotatedLandscape,
      stageScale,
      stageWidth: Math.round(landscapeRawW / stageScale),
      stageHeight: Math.round(landscapeRawH / stageScale),
    };
  }, [rawWinSize, settings.autoLandscape]);

  const isCompactDesktop = viewport.stageScale < 0.95;

  const toStageCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (viewport.isRotatedLandscape) {
        return {
          x: clientY / viewport.stageScale,
          y: (viewport.vw - clientX) / viewport.stageScale,
        };
      }
      return {
        x: clientX / viewport.stageScale,
        y: clientY / viewport.stageScale,
      };
    },
    [viewport]
  );

  const toClientCoords = useCallback(
    (stageX: number, stageY: number) => {
      if (viewport.isRotatedLandscape) {
        return {
          x: viewport.vw - stageY * viewport.stageScale,
          y: stageX * viewport.stageScale,
        };
      }
      return {
        x: stageX * viewport.stageScale,
        y: stageY * viewport.stageScale,
      };
    },
    [viewport]
  );

  // Attempt native Screen Orientation API lock to landscape on launch & fullscreen
  useEffect(() => {
    const tryLockLandscape = () => {
      if (!settings.autoLandscape) return;
      try {
        const orientation = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
        orientation?.lock?.('landscape').catch(() => {});
      } catch {
        // Fallback handled automatically by our CSS 90deg Landscape Engine
      }
    };
    tryLockLandscape();
  }, [settings.autoLandscape, isFullscreen]);

  // Persist settings, fs, installed apps
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fs, JSON.stringify(fsItems));
    } catch {
      // Ignore quota errors
    }
  }, [fsItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.installed, JSON.stringify(installedApps));
    } catch {
      // Ignore quota errors
    }
  }, [installedApps]);

  // Apply Dark Mode & Accent CSS variables to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const accent = ACCENT_PRESETS.find((p) => p.id === settings.accentId) || ACCENT_PRESETS[0];
    const activeHex = settings.theme === 'dark' ? accent.darkHex : accent.lightHex;
    root.style.setProperty('--win-accent', activeHex);
    root.style.setProperty('--win-accent-light', accent.darkHex);
  }, [settings.theme, settings.accentId]);

  // Viewport & Fullscreen listeners
  useEffect(() => {
    const onResize = () => setRawWinSize({ vw: window.innerWidth, vh: window.innerHeight });
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement
          .requestFullscreen?.()
          .then(() => {
            const orientation = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
            orientation?.lock?.('landscape').catch(() => {});
          })
          .catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore if blocked
    }
  }, []);

  const closeAllOverlays = useCallback(() => {
    setStartOpen(false);
    setSearchMode(false);
    setStartContextOpen(false);
    setQuickSettingsOpen(false);
    setHiddenIconsOpen(false);
    setNotifCenterOpen(false);
    setWidgetsOpen(false);
    setTaskViewOpen(false);
    setContextMenu(null);
  }, []);

  const openStartWithSearch = useCallback(() => {
    closeAllOverlays();
    setStartOpen(true);
    setSearchMode(true);
  }, [closeAllOverlays]);

  const pushNotification = useCallback(
    (title: string, message: string, appId?: AppId) => {
      const item: OSNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        appId,
        timestamp: Date.now(),
      };
      setNotifications((prev) => [item, ...prev].slice(0, 20));
      setToast(item);
      playWinChime('notify', settings.volume);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
    },
    [settings.volume]
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const clearNotifications = useCallback(() => setNotifications([]), []);

  const updateSettings = useCallback((partial: Partial<OSSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.theme && !partial.wallpaperId && !prev.customWallpaperUrl) {
        if (partial.theme === 'light' && prev.wallpaperId === 'bloom-dark') {
          next.wallpaperId = 'bloom-light';
        } else if (partial.theme === 'dark' && prev.wallpaperId === 'bloom-light') {
          next.wallpaperId = 'bloom-dark';
        }
      }
      return next;
    });
  }, []);

  const activeWallpaper = useMemo(() => {
    return WALLPAPERS.find((w) => w.id === settings.wallpaperId) || WALLPAPERS[1];
  }, [settings.wallpaperId]);

  const activeWallpaperUrl = settings.customWallpaperUrl || activeWallpaper.url;
  const activeWallpaperFallback = activeWallpaper.fallbackGradient;

  const triggerRestart = useCallback(() => {
    closeAllOverlays();
    setPowerState('restarting');
    window.setTimeout(() => {
      setPowerState('locked');
    }, 2200);
  }, [closeAllOverlays]);

  const installApp = useCallback(
    (appId: AppId) => {
      setInstalledApps((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
      const meta = APP_CATALOG.find((a) => a.id === appId);
      if (meta) {
        pushNotification('Microsoft Store', `${meta.name} has been installed and pinned to Start.`, 'store');
      }
    },
    [pushNotification]
  );

  const uninstallApp = useCallback((appId: AppId) => {
    setInstalledApps((prev) => prev.filter((id) => id !== appId));
    setWindows((prev) => prev.filter((w) => w.appId !== appId));
  }, []);

  // Window Management (uses virtual logical stageWidth & stageHeight!)
  const openApp = useCallback(
    (appId: AppId, payload?: WindowPayload) => {
      closeAllOverlays();
      const meta = APP_CATALOG.find((a) => a.id === appId);
      if (!meta) return;

      setWindows((prev) => {
        const existing =
          !payload && ['settings', 'store', 'calculator', 'clock', 'game2048', 'taskmgr'].includes(appId)
            ? prev.find((w) => w.appId === appId)
            : null;

        if (existing) {
          zCounterRef.current += 1;
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id
              ? { ...w, isMinimized: false, zIndex: zCounterRef.current }
              : w
          );
        }

        zCounterRef.current += 1;
        const sw = viewport.stageWidth;
        const sh = viewport.stageHeight - 48;

        const wWidth = Math.min(meta.defaultWidth, Math.max(420, sw - 48));
        const wHeight = Math.min(meta.defaultHeight, Math.max(380, sh - 36));
        const cascadeOffset = (prev.length % 5) * 24;
        const x = Math.max(16, Math.min(sw - wWidth - 16, Math.round((sw - wWidth) / 2) + cascadeOffset - 30));
        const y = Math.max(12, Math.min(sh - wHeight - 12, Math.round((sh - wHeight) / 2) + cascadeOffset - 20));

        const id = `win_${appId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        const newWin: WindowInstance = {
          id,
          appId,
          title: settings.language === 'hi' ? meta.nameHi : meta.name,
          x,
          y,
          width: wWidth,
          height: wHeight,
          zIndex: zCounterRef.current,
          isMinimized: false,
          isMaximized: settings.autoMaximizeMobile && isCompactDesktop,
          snapZone: 'none',
          payload,
        };
        setActiveWindowId(id);
        return [...prev, newWin];
      });
    },
    [closeAllOverlays, isCompactDesktop, settings.autoMaximizeMobile, settings.language, viewport.stageHeight, viewport.stageWidth]
  );

  // Global Windows keyboard shortcuts (Alt+R / Ctrl+Shift+Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
        e.preventDefault();
        openApp('taskmgr');
      } else if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setRunDialogOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openApp]);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== id);
      const top = remaining
        .filter((w) => !w.isMinimized)
        .sort((a, b) => b.zIndex - a.zIndex)[0];
      setActiveWindowId(top ? top.id : null);
      return remaining;
    });
  }, []);

  const focusWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    setActiveWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, isMinimized: false, zIndex: zCounterRef.current } : w
      )
    );
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w));
      const top = next
        .filter((w) => !w.isMinimized)
        .sort((a, b) => b.zIndex - a.zIndex)[0];
      setActiveWindowId(top ? top.id : null);
      return next;
    });
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    setActiveWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, isMaximized: !w.isMaximized, snapZone: 'none', zIndex: zCounterRef.current }
          : w
      )
    );
  }, []);

  const snapWindow = useCallback((id: string, zone: SnapZone) => {
    zCounterRef.current += 1;
    setActiveWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, isMaximized: false, isMinimized: false, snapZone: zone, zIndex: zCounterRef.current }
          : w
      )
    );
  }, []);

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, x, y, isMaximized: false, snapZone: 'none' } : w
      )
    );
  }, []);

  const resizeWindow = useCallback(
    (id: string, width: number, height: number, x?: number, y?: number) => {
      setWindows((prev) =>
        prev.map((w) =>
          w.id === id
            ? {
                ...w,
                width: Math.max(320, width),
                height: Math.max(260, height),
                x: x !== undefined ? x : w.x,
                y: y !== undefined ? y : w.y,
                snapZone: 'none',
              }
            : w
        )
      );
    },
    []
  );

  const updateWindowTitle = useCallback((id: string, title: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id && w.title !== title ? { ...w, title } : w))
    );
  }, []);

  const minimizeAllWindows = useCallback(() => {
    closeAllOverlays();
    setWindows((prev) => {
      const anyVisible = prev.some((w) => !w.isMinimized);
      return prev.map((w) => ({ ...w, isMinimized: anyVisible }));
    });
    setActiveWindowId(null);
  }, [closeAllOverlays]);

  // File System Operations
  const createFSItem = useCallback(
    (
      parentId: string,
      name: string,
      type: FSItemType,
      content = '',
      imageUrl?: string
    ): FSItem => {
      const ts = Date.now();
      const newItem: FSItem = {
        id: `fs_${ts}_${Math.random().toString(36).slice(2, 6)}`,
        parentId,
        name,
        type,
        content,
        imageUrl,
        createdAt: ts,
        updatedAt: ts,
        sizeBytes: imageUrl ? 480000 : new Blob([content]).size,
      };
      setFsItems((prev) => [...prev, newItem]);
      return newItem;
    },
    []
  );

  const updateFSItem = useCallback((id: string, updates: Partial<FSItem>) => {
    setFsItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextContent = updates.content !== undefined ? updates.content : item.content;
        return {
          ...item,
          ...updates,
          updatedAt: Date.now(),
          sizeBytes:
            updates.sizeBytes !== undefined
              ? updates.sizeBytes
              : nextContent !== undefined
                ? new Blob([nextContent]).size
                : item.sizeBytes,
        };
      })
    );
  }, []);

  const moveToTrash = useCallback((id: string) => {
    setFsItems((prev) =>
      prev.map((item) =>
        item.id === id && !item.isSystem
          ? { ...item, inTrash: true, originalParentId: item.parentId }
          : item
      )
    );
  }, []);

  const restoreFromTrash = useCallback((id: string) => {
    setFsItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, inTrash: false, parentId: item.originalParentId || 'root-documents' }
          : item
      )
    );
  }, []);

  const deletePermanently = useCallback((id: string) => {
    setFsItems((prev) => prev.filter((item) => item.id !== id && item.parentId !== id));
  }, []);

  const emptyTrash = useCallback(() => {
    setFsItems((prev) => prev.filter((item) => !item.inTrash));
  }, []);

  const openFSItem = useCallback(
    (item: FSItem) => {
      if (item.type === 'folder') {
        openApp('explorer', { folderId: item.id });
      } else if (item.type === 'shortcut') {
        openApp('edge', { initialUrl: item.content || 'chrome://newtab' });
      } else if (item.type === 'text') {
        openApp('notepad', { fileId: item.id });
      } else if (item.type === 'image') {
        openApp('photos', { fileId: item.id });
      } else if (item.type === 'code') {
        if (!installedApps.includes('codestudio')) {
          openApp('notepad', { fileId: item.id });
        } else {
          openApp('codestudio', { fileId: item.id });
        }
      }
    },
    [installedApps, openApp]
  );

  const refreshDesktop = useCallback(() => {
    setDesktopRefreshTick((t) => t + 1);
  }, []);

  const resetSimulator = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.settings);
    localStorage.removeItem(STORAGE_KEYS.fs);
    localStorage.removeItem(STORAGE_KEYS.installed);
    setSettings(DEFAULT_SETTINGS);
    setFsItems(INITIAL_FILESYSTEM);
    setInstalledApps(APP_CATALOG.filter((a) => a.preinstalled).map((a) => a.id));
    setWindows([]);
    pushNotification('System Reset', 'Windows 11 simulator restored to factory defaults.', 'settings');
  }, [pushNotification]);

  const value: OSContextValue = {
    powerState,
    setPowerState,
    triggerRestart,
    viewport,
    toStageCoords,
    toClientCoords,
    isCompactDesktop,
    isFullscreen,
    toggleFullscreen,
    settings,
    updateSettings,
    activeWallpaperUrl,
    activeWallpaperFallback,
    resetSimulator,
    installedApps,
    installApp,
    uninstallApp,
    windows,
    activeWindowId,
    openApp,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    snapWindow,
    moveWindow,
    resizeWindow,
    updateWindowTitle,
    minimizeAllWindows,
    startOpen,
    setStartOpen,
    searchMode,
    setSearchMode,
    openStartWithSearch,
    startContextOpen,
    setStartContextOpen,
    quickSettingsOpen,
    setQuickSettingsOpen,
    hiddenIconsOpen,
    setHiddenIconsOpen,
    notifCenterOpen,
    setNotifCenterOpen,
    widgetsOpen,
    setWidgetsOpen,
    taskViewOpen,
    setTaskViewOpen,
    touchpadOpen,
    setTouchpadOpen,
    runDialogOpen,
    setRunDialogOpen,
    contextMenu,
    setContextMenu,
    closeAllOverlays,
    notifications,
    toast,
    pushNotification,
    clearNotifications,
    dismissToast,
    fsItems,
    createFSItem,
    updateFSItem,
    moveToTrash,
    restoreFromTrash,
    deletePermanently,
    emptyTrash,
    openFSItem,
    desktopRefreshTick,
    refreshDesktop,
  };

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
};

export function useOS(): OSContextValue {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used within OSProvider');
  return ctx;
}
