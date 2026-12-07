import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  FilePlus,
  RefreshCw,
  Monitor,
  Palette,
  Terminal,
  Trash2,
  Grid2x2,
  Activity,
  ChevronRight,
  ArrowUpDown,
  PlusCircle,
  Check,
  Pencil,
  Info,
  Link2,
  Image as ImageIcon,
  FileCode2,
  MoreHorizontal,
  FolderOpen,
  Wallpaper,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { APP_CATALOG, WALLPAPERS, t } from '../../data/initialData';
import { AppIcon, FolderIcon, RecycleBinIcon, TextFileIcon, ThisPCIcon } from '../AppIcons';
import { AppId, FSItem } from '../../types/os';

type SubmenuKind = 'view' | 'sort' | 'new' | null;

interface UnifiedDesktopEntry {
  key: string;
  label: string;
  iconNode: React.ReactNode;
  onOpen: () => void;
  fsItem?: FSItem;
  sortName: string;
  sortSize: number;
  sortTypeOrder: number;
  sortDate: number;
}

function parseAppSizeBytes(sizeLabel: string): number {
  const m = sizeLabel.match(/([\d.]+)\s*MB/i);
  if (m) return Math.round(Number(m[1]) * 1024 * 1024);
  return 64 * 1024 * 1024;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getUniqueName(existingNames: string[], base: string, ext = ''): string {
  const lower = new Set(existingNames.map((n) => n.toLowerCase()));
  const first = `${base}${ext}`;
  if (!lower.has(first.toLowerCase())) return first;
  let n = 2;
  while (lower.has(`${base} (${n})${ext}`.toLowerCase())) {
    n += 1;
  }
  return `${base} (${n})${ext}`;
}

export const Desktop: React.FC = () => {
  const {
    settings,
    updateSettings,
    activeWallpaperUrl,
    activeWallpaperFallback,
    installedApps,
    fsItems,
    openApp,
    openFSItem,
    createFSItem,
    updateFSItem,
    moveToTrash,
    closeAllOverlays,
    contextMenu,
    setContextMenu,
    desktopRefreshTick,
    refreshDesktop,
    viewport,
    toStageCoords,
    isCompactDesktop,
    pushNotification,
  } = useOS();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [activeSubmenu, setActiveSubmenu] = useState<SubmenuKind>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const renameStartedAtRef = useRef<number>(0);

  // Reset submenu & expanded options whenever context menu closes or opens fresh
  useEffect(() => {
    setActiveSubmenu(null);
    setShowMoreOptions(false);
  }, [contextMenu]);

  // Auto-focus & select filename (before extension) when entering inline rename mode
  useEffect(() => {
    if (!renamingId) return;
    const raf = window.requestAnimationFrame(() => {
      const el = renameInputRef.current;
      if (!el) return;
      el.focus();
      const val = el.value;
      const dotIdx = val.lastIndexOf('.');
      if (dotIdx > 0) {
        el.setSelectionRange(0, dotIdx);
      } else {
        el.select();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [renamingId]);

  const trashCount = useMemo(() => fsItems.filter((f) => f.inTrash).length, [fsItems]);

  const desktopUserItems = useMemo(
    () => fsItems.filter((f) => f.parentId === 'root-desktop' && !f.inTrash),
    [fsItems]
  );

  const desktopApps = useMemo(
    () => APP_CATALOG.filter((a) => a.showOnDesktop && installedApps.includes(a.id)),
    [installedApps]
  );

  const iconSizing = useMemo(() => {
    if (settings.desktopIconSize === 'sm') {
      return { box: 'w-[74px] py-1.5', icon: 'w-8 h-8', text: 'text-[11px]', rows: 'grid-rows-7' };
    }
    if (settings.desktopIconSize === 'lg') {
      return { box: 'w-[106px] py-2.5', icon: 'w-14 h-14', text: 'text-[12.5px]', rows: 'grid-rows-4' };
    }
    return { box: 'w-[86px] py-2', icon: 'w-10 h-10', text: 'text-[11.5px]', rows: 'grid-rows-6' };
  }, [settings.desktopIconSize]);

  const startRenameItem = useCallback((item: FSItem) => {
    renameStartedAtRef.current = Date.now();
    setSelectedId(`fs-${item.id}`);
    setRenamingId(item.id);
    setRenameDraft(item.name);
    setContextMenu(null);
  }, [setContextMenu]);

  const commitRename = useCallback(() => {
    if (!renamingId) return;
    // Ignore accidental instant blur within 120ms of opening rename on touch devices
    if (Date.now() - renameStartedAtRef.current < 120) {
      renameInputRef.current?.focus();
      return;
    }
    const target = fsItems.find((i) => i.id === renamingId);
    const trimmed = renameDraft.trim().replace(/[\\/:*?"<>|]/g, '');
    if (target && trimmed && trimmed !== target.name) {
      updateFSItem(target.id, { name: trimmed });
    }
    setRenamingId(null);
  }, [fsItems, renameDraft, renamingId, updateFSItem]);

  const cancelRename = useCallback(() => {
    setRenamingId(null);
  }, []);

  // Keyboard shortcuts: F2 to rename selected desktop folder/file, Delete to move to Recycle Bin
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (renamingId) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!selectedId || !selectedId.startsWith('fs-')) return;

      const fsId = selectedId.slice(3);
      const item = fsItems.find((i) => i.id === fsId && !i.inTrash);
      if (!item) return;

      if (e.key === 'F2') {
        e.preventDefault();
        startRenameItem(item);
      } else if (e.key === 'Delete') {
        e.preventDefault();
        moveToTrash(item.id);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fsItems, moveToTrash, renamingId, selectedId, startRenameItem]);

  const triggerRefresh = useCallback(() => {
    setContextMenu(null);
    setFlicker(true);
    refreshDesktop();
    window.setTimeout(() => setFlicker(false), 150);
  }, [refreshDesktop, setContextMenu]);

  const openContextAtClient = (
    clientX: number,
    clientY: number,
    type: 'desktop' | 'icon',
    targetId?: string
  ) => {
    closeAllOverlays();
    const pos = toStageCoords(clientX, clientY);
    const menuW = 232;
    const menuH = type === 'desktop' ? 320 : 210;
    const x = Math.min(pos.x, viewport.stageWidth - menuW - 10);
    const y = Math.min(pos.y, viewport.stageHeight - menuH - 54);
    setContextMenu({ x: Math.max(8, x), y: Math.max(8, y), type, targetId });
  };

  const handleDesktopContextMenu = (
    e: React.MouseEvent,
    type: 'desktop' | 'icon',
    targetId?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    openContextAtClient(e.clientX, e.clientY, type, targetId);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Authentic Windows blue drag-selection marquee + mobile long-press right-click
  const handleDesktopPointerDown = (e: React.PointerEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.button === 2) return;
    if (renamingId) commitRename();
    setSelectedId(null);
    closeAllOverlays();

    if (e.pointerType === 'touch') {
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      longPressTimerRef.current = window.setTimeout(() => {
        openContextAtClient(startClientX, startClientY, 'desktop');
      }, 520);
      return;
    }

    // Mouse drag marquee selection box
    const start = toStageCoords(e.clientX, e.clientY);
    setMarquee({ x1: start.x, y1: start.y, x2: start.x, y2: start.y });

    const onMove = (ev: PointerEvent) => {
      const cur = toStageCoords(ev.clientX, ev.clientY);
      setMarquee((prev) => (prev ? { ...prev, x2: cur.x, y2: cur.y } : null));
    };
    const onUp = () => {
      setMarquee(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // New > Folder / Shortcut / Text Document / Bitmap image / HTML Document -> immediately enters inline Rename mode!
  const createDesktopItemAndRename = (kind: 'folder' | 'shortcut' | 'text' | 'bitmap' | 'html') => {
    const existingNames = desktopUserItems.map((i) => i.name);
    let created: FSItem;

    if (!settings.showDesktopIcons) {
      updateSettings({ showDesktopIcons: true });
    }

    if (kind === 'folder') {
      const name = getUniqueName(existingNames, 'New folder');
      created = createFSItem('root-desktop', name, 'folder');
    } else if (kind === 'shortcut') {
      const name = getUniqueName(existingNames, 'New Shortcut');
      created = createFSItem('root-desktop', name, 'shortcut', 'chrome://newtab');
    } else if (kind === 'bitmap') {
      const name = getUniqueName(existingNames, 'New Bitmap Image', '.bmp');
      created = createFSItem(
        'root-desktop',
        name,
        'image',
        '',
        '/src/assets/images/win11_bloom_light_1796587283058.jpg'
      );
    } else if (kind === 'html') {
      const name = getUniqueName(existingNames, 'New Web Page', '.html');
      created = createFSItem(
        'root-desktop',
        name,
        'code',
        '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello Windows 11</h1>\n</body>\n</html>'
      );
    } else {
      const name = getUniqueName(existingNames, 'New Text Document', '.txt');
      created = createFSItem('root-desktop', name, 'text', '');
    }

    startRenameItem(created);
  };

  const handleSortSelect = (by: 'name' | 'size' | 'type' | 'date') => {
    const nextAsc = settings.desktopSortBy === by ? !settings.desktopSortAsc : by !== 'date';
    updateSettings({ desktopSortBy: by, desktopSortAsc: nextAsc });
    triggerRefresh();
  };

  const cycleNextWallpaper = () => {
    const idx = WALLPAPERS.findIndex((w) => w.id === settings.wallpaperId);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    updateSettings({ wallpaperId: next.id, customWallpaperUrl: null });
    setContextMenu(null);
  };

  const handleOpenApp = useCallback((appId: AppId) => openApp(appId), [openApp]);

  // Unified sorted desktop entries (System + Apps + User Folders/Files)
  const sortedDesktopEntries = useMemo<UnifiedDesktopEntry[]>(() => {
    const entries: UnifiedDesktopEntry[] = [
      {
        key: 'sys-thispc',
        label: t(settings.language, 'thisPc'),
        iconNode: <ThisPCIcon className={iconSizing.icon} />,
        onOpen: () => openApp('explorer', { folderId: 'this-pc' }),
        sortName: '00_this pc',
        sortSize: 256 * 1024 * 1024 * 1024,
        sortTypeOrder: 0,
        sortDate: 1,
      },
      {
        key: 'sys-trash',
        label: t(settings.language, 'recycleBin'),
        iconNode: <RecycleBinIcon className={iconSizing.icon} hasItems={trashCount > 0} />,
        onOpen: () => openApp('explorer', { folderId: 'recycle-bin' }),
        sortName: '01_recycle bin',
        sortSize: trashCount * 1024,
        sortTypeOrder: 0,
        sortDate: 2,
      },
      ...desktopApps.map((app, i) => ({
        key: `app-${app.id}`,
        label: settings.language === 'hi' ? app.nameHi : app.name,
        iconNode: <AppIcon appId={app.id} className={iconSizing.icon} />,
        onOpen: () => handleOpenApp(app.id),
        sortName: app.name.toLowerCase(),
        sortSize: parseAppSizeBytes(app.sizeLabel),
        sortTypeOrder: 2,
        sortDate: 1000 + i * 1000,
      })),
      ...desktopUserItems.map((item) => ({
        key: `fs-${item.id}`,
        label: item.name,
        iconNode:
          item.type === 'folder' ? (
            <FolderIcon className={iconSizing.icon} />
          ) : item.type === 'shortcut' ? (
            <div className="relative">
              <AppIcon appId="edge" className={iconSizing.icon} />
              <span className="absolute -bottom-0.5 -left-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-[3px] bg-white text-[#0067c0] shadow-xs">
                <Link2 className="h-2.5 w-2.5" />
              </span>
            </div>
          ) : item.type === 'image' && item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              className={`${iconSizing.icon} rounded object-cover border border-white/40`}
            />
          ) : (
            <TextFileIcon className={iconSizing.icon} />
          ),
        onOpen: () => openFSItem(item),
        fsItem: item,
        sortName: item.name.toLowerCase(),
        sortSize: item.sizeBytes,
        sortTypeOrder: item.type === 'folder' ? 1 : item.type === 'shortcut' ? 2 : 3,
        sortDate: item.updatedAt,
      })),
    ];

    const dir = settings.desktopSortAsc ? 1 : -1;
    const by = settings.desktopSortBy || 'name';

    return entries.sort((a, b) => {
      // Keep This PC and Recycle Bin pinned at top when sorting by Name/Type unless descending
      if (by === 'name') {
        const aIsSys = a.sortTypeOrder === 0;
        const bIsSys = b.sortTypeOrder === 0;
        if (aIsSys && !bIsSys) return -1;
        if (!aIsSys && bIsSys) return 1;
        return a.sortName.localeCompare(b.sortName) * dir;
      }
      if (by === 'size') {
        return (a.sortSize - b.sortSize) * dir || a.sortName.localeCompare(b.sortName);
      }
      if (by === 'type') {
        return (a.sortTypeOrder - b.sortTypeOrder) * dir || a.sortName.localeCompare(b.sortName);
      }
      // date modified
      return (a.sortDate - b.sortDate) * dir || a.sortName.localeCompare(b.sortName);
    });
  }, [
    desktopApps,
    desktopUserItems,
    handleOpenApp,
    iconSizing.icon,
    openApp,
    openFSItem,
    settings.desktopSortAsc,
    settings.desktopSortBy,
    settings.language,
    trashCount,
  ]);

  const activateOrSelect = (id: string, action: () => void) => {
    if (isCompactDesktop && settings.singleTapDesktop) {
      action();
    } else if (selectedId === id) {
      action();
    } else {
      setSelectedId(id);
    }
  };

  const marqueeRect = marquee
    ? {
        left: Math.min(marquee.x1, marquee.x2),
        top: Math.min(marquee.y1, marquee.y2),
        width: Math.abs(marquee.x2 - marquee.x1),
        height: Math.abs(marquee.y2 - marquee.y1),
      }
    : null;

  const submenuFlipLeft = contextMenu
    ? contextMenu.x + 232 + 215 > viewport.stageWidth - 8
    : false;
  const submenuAlignBottom = contextMenu
    ? contextMenu.y > viewport.stageHeight - 280
    : false;

  const targetFsItem =
    contextMenu?.type === 'icon' && contextMenu.targetId
      ? fsItems.find((i) => i.id === contextMenu.targetId) || null
      : null;

  return (
    <div
      className="absolute inset-0 overflow-hidden select-none"
      style={{ background: activeWallpaperFallback }}
      onPointerDown={handleDesktopPointerDown}
      onPointerUp={cancelLongPress}
      onPointerMove={cancelLongPress}
      onContextMenu={(e) => handleDesktopContextMenu(e, 'desktop')}
    >
      {/* Wallpaper Layer */}
      {!imgFailed && (
        <img
          key={activeWallpaperUrl}
          src={activeWallpaperUrl}
          alt="Windows 11 Desktop Wallpaper"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          onLoad={() => setImgFailed(false)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
        />
      )}

      {/* Authentic Windows Blue Drag-Selection Box */}
      {marqueeRect && marqueeRect.width > 4 && marqueeRect.height > 4 && (
        <div
          style={marqueeRect}
          className="pointer-events-none absolute z-20 border border-[#0078d4] bg-[#0078d4]/25"
        />
      )}

      {/* Authentic Windows 11 Vertical Left-Side Desktop Icon Columns */}
      {settings.showDesktopIcons && (
        <div
          key={desktopRefreshTick}
          onPointerDown={handleDesktopPointerDown}
          className={`relative z-10 h-[calc(100%-48px)] w-full p-2.5 transition-opacity duration-150 ${
            flicker ? 'opacity-20' : 'opacity-100'
          }`}
        >
          <div className={`inline-grid max-h-full grid-flow-col ${iconSizing.rows} gap-x-1 gap-y-1.5 content-start`}>
            {sortedDesktopEntries.map((entry) => {
              const isSelected = selectedId === entry.key;
              const isRenaming = Boolean(entry.fsItem && renamingId === entry.fsItem.id);

              return (
                <div
                  key={entry.key}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => {
                    if (isRenaming) {
                      e.stopPropagation();
                      return;
                    }
                    if (e.pointerType === 'touch' && entry.fsItem) {
                      const cx = e.clientX;
                      const cy = e.clientY;
                      const fsId = entry.fsItem.id;
                      longPressTimerRef.current = window.setTimeout(() => {
                        setSelectedId(entry.key);
                        openContextAtClient(cx, cy, 'icon', fsId);
                      }, 520);
                    }
                  }}
                  onPointerUp={cancelLongPress}
                  onPointerMove={cancelLongPress}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isRenaming) return;
                    if (renamingId) commitRename();
                    closeAllOverlays();
                    activateOrSelect(entry.key, entry.onOpen);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (isRenaming) return;
                    entry.onOpen();
                  }}
                  onContextMenu={(e) => {
                    if (entry.fsItem) {
                      setSelectedId(entry.key);
                      handleDesktopContextMenu(e, 'icon', entry.fsItem.id);
                    } else {
                      handleDesktopContextMenu(e, 'desktop');
                    }
                  }}
                  className={`group flex cursor-pointer flex-col items-center justify-start gap-1 rounded-[4px] border px-1 text-center transition-colors focus-visible:outline-none ${iconSizing.box} ${
                    isSelected || isRenaming
                      ? 'border-white/45 bg-white/24 backdrop-blur-[2px]'
                      : 'border-transparent hover:border-white/20 hover:bg-white/12 active:bg-white/22'
                  }`}
                >
                  <div className="flex items-center justify-center drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)] transition-transform duration-100 group-active:scale-95">
                    {entry.iconNode}
                  </div>

                  {isRenaming ? (
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          cancelRename();
                        }
                      }}
                      aria-label="Rename item"
                      className="w-full rounded-[3px] border border-[#0067c0] bg-white px-1 py-0.5 text-center text-[11px] font-medium text-slate-900 shadow-sm outline-none dark:border-[#4cc2ff] dark:bg-[#1f1f1f] dark:text-white"
                    />
                  ) : (
                    <span
                      className={`w-full line-clamp-2 break-words leading-[1.2] font-normal text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.92)] ${iconSizing.text}`}
                    >
                      {entry.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exact Windows 11 Acrylic Context Menu with Cascading View / Sort by / New Submenus */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="win-acrylic win-window-shadow absolute z-[85] w-[232px] rounded-xl border border-slate-300/70 dark:border-white/14 p-1.5 text-[12.5px] text-slate-800 dark:text-slate-100"
        >
          {contextMenu.type === 'icon' && targetFsItem ? (
            <>
              {/* Authentic Windows 11 Top Quick Action Strip for File/Folder */}
              <div className="mb-1 flex items-center gap-1 border-b border-slate-300/60 dark:border-white/10 px-1 pb-1.5">
                <button
                  type="button"
                  title={t(settings.language, 'rename')}
                  onClick={() => startRenameItem(targetFsItem)}
                  className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title={t(settings.language, 'delete')}
                  onClick={() => {
                    moveToTrash(targetFsItem.id);
                    setContextMenu(null);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  openFSItem(targetFsItem);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left font-medium hover:bg-black/6 dark:hover:bg-white/10"
              >
                <FolderOpen className="w-4 h-4 opacity-80" />
                <span>{t(settings.language, 'open')}</span>
              </button>

              <button
                type="button"
                onClick={() => startRenameItem(targetFsItem)}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <span className="flex items-center gap-2.5">
                  <Pencil className="w-4 h-4 opacity-75" />
                  <span>{t(settings.language, 'rename')}</span>
                </span>
                <span className="text-[10.5px] text-slate-400">F2</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  moveToTrash(targetFsItem.id);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t(settings.language, 'delete')}</span>
              </button>

              <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

              <button
                type="button"
                onClick={() => {
                  const mod = new Date(targetFsItem.updatedAt).toLocaleString();
                  pushNotification(
                    `${targetFsItem.name} — Properties`,
                    `Type: ${targetFsItem.type.toUpperCase()} · Size: ${formatBytes(targetFsItem.sizeBytes)} · Modified: ${mod}`,
                    'explorer'
                  );
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <Info className="w-4 h-4 opacity-75" />
                <span>{t(settings.language, 'properties')}</span>
              </button>
            </>
          ) : (
            <>
              {/* 1. VIEW > Submenu (Large / Medium / Small icons + Auto arrange + Show desktop icons) */}
              <div
                className="relative"
                onMouseEnter={() => setActiveSubmenu('view')}
              >
                <button
                  type="button"
                  onClick={() => setActiveSubmenu((cur) => (cur === 'view' ? null : 'view'))}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                    activeSubmenu === 'view'
                      ? 'bg-black/7 dark:bg-white/12'
                      : 'hover:bg-black/6 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Grid2x2 className="w-4 h-4 opacity-75" />
                    <span>{t(settings.language, 'viewMenu')}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                {activeSubmenu === 'view' && (
                  <div
                    className={`win-acrylic win-window-shadow absolute top-0 z-[90] w-[205px] rounded-xl border border-slate-300/70 dark:border-white/14 p-1.5 ${
                      submenuFlipLeft ? 'right-full mr-1.5' : 'left-full ml-1.5'
                    }`}
                  >
                    {(
                      [
                        { id: 'lg', label: t(settings.language, 'largeIcons') },
                        { id: 'md', label: t(settings.language, 'mediumIcons') },
                        { id: 'sm', label: t(settings.language, 'smallIcons') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          updateSettings({ desktopIconSize: opt.id });
                          setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex h-3.5 w-3.5 items-center justify-center">
                          {settings.desktopIconSize === opt.id && (
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    ))}

                    <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ autoArrangeIcons: !settings.autoArrangeIcons });
                        setContextMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span className="flex h-3.5 w-3.5 items-center justify-center">
                        {settings.autoArrangeIcons && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span>{t(settings.language, 'autoArrangeIcons')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        updateSettings({ showDesktopIcons: !settings.showDesktopIcons });
                        setContextMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span className="flex h-3.5 w-3.5 items-center justify-center">
                        {settings.showDesktopIcons && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span>{t(settings.language, 'showDesktopIcons')}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 2. SORT BY > Submenu (Name / Size / Item type / Date modified) */}
              <div
                className="relative"
                onMouseEnter={() => setActiveSubmenu('sort')}
              >
                <button
                  type="button"
                  onClick={() => setActiveSubmenu((cur) => (cur === 'sort' ? null : 'sort'))}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                    activeSubmenu === 'sort'
                      ? 'bg-black/7 dark:bg-white/12'
                      : 'hover:bg-black/6 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <ArrowUpDown className="w-4 h-4 opacity-75" />
                    <span>{t(settings.language, 'sortBy')}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                {activeSubmenu === 'sort' && (
                  <div
                    className={`win-acrylic win-window-shadow absolute top-0 z-[90] w-[195px] rounded-xl border border-slate-300/70 dark:border-white/14 p-1.5 ${
                      submenuFlipLeft ? 'right-full mr-1.5' : 'left-full ml-1.5'
                    }`}
                  >
                    {(
                      [
                        { id: 'name', label: t(settings.language, 'sortName') },
                        { id: 'size', label: t(settings.language, 'sortSize') },
                        { id: 'type', label: t(settings.language, 'sortItemType') },
                        { id: 'date', label: t(settings.language, 'sortDateModified') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSortSelect(opt.id)}
                        className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="flex h-3.5 w-3.5 items-center justify-center">
                            {settings.desktopSortBy === opt.id && (
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-white" />
                            )}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        {settings.desktopSortBy === opt.id && (
                          <span className="text-[10px] text-slate-400">
                            {settings.desktopSortAsc ? '↑' : '↓'}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. REFRESH */}
              <button
                type="button"
                onMouseEnter={() => setActiveSubmenu(null)}
                onClick={triggerRefresh}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <RefreshCw className="w-4 h-4 opacity-75" />
                <span>{t(settings.language, 'refresh')}</span>
              </button>

              <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

              {/* 4. NEW > Cascading Submenu (Folder / Shortcut / Bitmap image / Text Document / HTML) */}
              <div
                className="relative"
                onMouseEnter={() => setActiveSubmenu('new')}
              >
                <button
                  type="button"
                  onClick={() => setActiveSubmenu((cur) => (cur === 'new' ? null : 'new'))}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                    activeSubmenu === 'new'
                      ? 'bg-black/7 dark:bg-white/12'
                      : 'hover:bg-black/6 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <PlusCircle className="w-4 h-4 opacity-75" />
                    <span>{t(settings.language, 'newMenu')}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                {activeSubmenu === 'new' && (
                  <div
                    className={`win-acrylic win-window-shadow absolute z-[90] w-[205px] rounded-xl border border-slate-300/70 dark:border-white/14 p-1.5 ${
                      submenuFlipLeft ? 'right-full mr-1.5' : 'left-full ml-1.5'
                    } ${submenuAlignBottom ? 'bottom-0' : 'top-0'}`}
                  >
                    <button
                      type="button"
                      onClick={() => createDesktopItemAndRename('folder')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FolderPlus className="w-4 h-4 text-amber-500" />
                      <span>{t(settings.language, 'folder')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => createDesktopItemAndRename('shortcut')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <Link2 className="w-4 h-4 text-sky-500" />
                      <span>{t(settings.language, 'shortcut')}</span>
                    </button>

                    <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

                    <button
                      type="button"
                      onClick={() => createDesktopItemAndRename('bitmap')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                      <span>{t(settings.language, 'bitmapImage')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => createDesktopItemAndRename('text')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FilePlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>{t(settings.language, 'textDocument')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => createDesktopItemAndRename('html')}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <FileCode2 className="w-4 h-4 text-indigo-500" />
                      <span>{t(settings.language, 'htmlDocument')}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

              {/* 5. DISPLAY SETTINGS & PERSONALIZE */}
              <button
                type="button"
                onMouseEnter={() => setActiveSubmenu(null)}
                onClick={() => {
                  setContextMenu(null);
                  openApp('settings', { settingsTab: 'system' });
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <Monitor className="w-4 h-4 opacity-75" />
                <span>{t(settings.language, 'displaySettings')}</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setActiveSubmenu(null)}
                onClick={() => {
                  setContextMenu(null);
                  openApp('settings', { settingsTab: 'personalization' });
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <Palette className="w-4 h-4 text-sky-500" />
                <span>{t(settings.language, 'personalize')}</span>
              </button>

              <div className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />

              {/* 6. OPEN IN TERMINAL & SHOW MORE OPTIONS */}
              <button
                type="button"
                onMouseEnter={() => setActiveSubmenu(null)}
                onClick={() => {
                  setContextMenu(null);
                  openApp('terminal');
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <Terminal className="w-4 h-4 opacity-75" />
                <span>{t(settings.language, 'openTerminal')}</span>
              </button>

              {!showMoreOptions ? (
                <button
                  type="button"
                  onMouseEnter={() => setActiveSubmenu(null)}
                  onClick={() => setShowMoreOptions(true)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <MoreHorizontal className="w-4 h-4 opacity-75" />
                  <span>{t(settings.language, 'showMoreOptions')}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={cycleNextWallpaper}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Wallpaper className="w-4 h-4 opacity-75" />
                    <span>{t(settings.language, 'nextBackground')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      openApp('taskmgr');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Activity className="w-4 h-4 opacity-75" />
                    <span>{t(settings.language, 'taskManager')}</span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
