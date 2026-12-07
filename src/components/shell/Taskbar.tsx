import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  BatteryCharging,
  CloudSun,
  ChevronUp,
  MousePointer2,
  Maximize2,
  Minimize2,
  RotateCw,
  Activity,
  Terminal,
  Settings,
  FolderOpen,
  Play,
  Power,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { APP_CATALOG } from '../../data/initialData';
import { AppIcon, Win11StartIcon, Win11TaskViewIcon } from '../AppIcons';
import { AppId } from '../../types/os';

export const Taskbar: React.FC = () => {
  const {
    settings,
    updateSettings,
    windows,
    activeWindowId,
    openApp,
    focusWindow,
    minimizeWindow,
    closeWindow,
    minimizeAllWindows,
    startOpen,
    setStartOpen,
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
    setRunDialogOpen,
    setPowerState,
    isFullscreen,
    toggleFullscreen,
    closeAllOverlays,
    notifications,
  } = useOS();

  const [now, setNow] = useState(() => new Date());
  const [hoveredApp, setHoveredApp] = useState<AppId | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const pinnedIds: AppId[] = useMemo(
    () => APP_CATALOG.filter((a) => a.pinnedToTaskbar).map((a) => a.id),
    []
  );

  const taskbarApps: AppId[] = useMemo(() => {
    const runningIds = windows.map((w) => w.appId);
    return Array.from(new Set([...pinnedIds, ...runningIds]));
  }, [pinnedIds, windows]);

  const timeString = useMemo(() => {
    return now.toLocaleTimeString(settings.language === 'hi' ? 'hi-IN' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: !settings.clock24h,
    });
  }, [now, settings.clock24h, settings.language]);

  const dateString = useMemo(() => {
    return now.toLocaleDateString(settings.language === 'hi' ? 'hi-IN' : 'en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }, [now, settings.language]);

  const handleTaskbarAppClick = (appId: AppId) => {
    setHoveredApp(null);
    const matching = windows.filter((w) => w.appId === appId);
    if (matching.length === 0) {
      openApp(appId);
      return;
    }
    const topMatch = matching.sort((a, b) => b.zIndex - a.zIndex)[0];
    if (topMatch.id === activeWindowId && !topMatch.isMinimized) {
      minimizeWindow(topMatch.id);
    } else {
      closeAllOverlays();
      focusWindow(topMatch.id);
    }
  };

  const toggleOverlay = (setter: React.Dispatch<React.SetStateAction<boolean>>, current: boolean) => {
    closeAllOverlays();
    setter(!current);
  };

  return (
    <>
      {/* Win+X Power User Context Menu (Right-click Start) */}
      {startContextOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`win-acrylic win-window-shadow absolute bottom-[56px] z-[82] w-56 rounded-lg border border-slate-300/70 dark:border-white/14 py-1.5 text-[12.5px] text-slate-800 dark:text-slate-100 ${
            settings.taskbarAlign === 'left' ? 'left-2' : 'left-1/2 -translate-x-1/2 -ml-44'
          }`}
        >
          {[
            { label: 'Installed apps', icon: Settings, action: () => openApp('settings', { settingsTab: 'storage' }) },
            { label: 'System', icon: Settings, action: () => openApp('settings', { settingsTab: 'system' }) },
            { label: 'Terminal', icon: Terminal, action: () => openApp('terminal') },
            { label: 'Task Manager', icon: Activity, action: () => openApp('taskmgr') },
            { divider: true },
            { label: 'Settings', icon: Settings, action: () => openApp('settings') },
            { label: 'File Explorer', icon: FolderOpen, action: () => openApp('explorer') },
            { label: 'Search', icon: Search, action: () => openStartWithSearch() },
            { label: 'Run', icon: Play, action: () => { closeAllOverlays(); setRunDialogOpen(true); } },
            { divider: true },
            { label: 'Lock screen', icon: Power, action: () => { closeAllOverlays(); setPowerState('locked'); } },
            { label: 'Desktop', icon: Minimize2, action: () => minimizeAllWindows() },
          ].map((item, idx) =>
            'divider' in item ? (
              <div key={idx} className="my-1 h-px bg-slate-300/60 dark:bg-white/10" />
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setStartContextOpen(false);
                  item.action();
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
              >
                <item.icon className="w-3.5 h-3.5 opacity-75" />
                <span>{item.label}</span>
              </button>
            )
          )}
        </div>
      )}

      {/* System Tray Hidden Icons Overflow Flyout */}
      {hiddenIconsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="win-acrylic win-window-shadow absolute bottom-[56px] right-[185px] z-[80] grid grid-cols-2 gap-1 rounded-lg border border-slate-300/70 dark:border-white/14 p-1.5 text-slate-800 dark:text-slate-100"
        >
          <button
            type="button"
            title="Virtual Touchpad"
            onClick={() => {
              setTouchpadOpen((v) => !v);
              setHiddenIconsOpen(false);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-md ${
              touchpadOpen ? 'bg-win-accent text-white dark:text-slate-950' : 'hover:bg-black/8 dark:hover:bg-white/12'
            }`}
          >
            <MousePointer2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Toggle Auto-Landscape"
            onClick={() => {
              updateSettings({ autoLandscape: !settings.autoLandscape });
              setHiddenIconsOpen(false);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-md ${
              settings.autoLandscape ? 'bg-win-accent text-white dark:text-slate-950' : 'hover:bg-black/8 dark:hover:bg-white/12'
            }`}
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Fullscreen"
            onClick={() => {
              toggleFullscreen();
              setHiddenIconsOpen(false);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-md ${
              isFullscreen ? 'bg-win-accent text-white dark:text-slate-950' : 'hover:bg-black/8 dark:hover:bg-white/12'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            title="Task Manager"
            onClick={() => {
              setHiddenIconsOpen(false);
              openApp('taskmgr');
            }}
            className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/8 dark:hover:bg-white/12"
          >
            <Activity className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Exact 48px Windows 11 Taskbar */}
      <footer
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          closeAllOverlays();
          setStartContextOpen(true);
        }}
        className="win-taskbar absolute bottom-0 left-0 right-0 z-[70] flex h-[48px] items-center justify-between border-t border-slate-300/60 dark:border-white/12 px-2 text-slate-800 dark:text-slate-100"
      >
        {/* Left Zone: Weather Widgets */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => toggleOverlay(setWidgetsOpen, widgetsOpen)}
            title="Widgets"
            className={`flex h-[38px] items-center gap-2 rounded-[5px] px-2.5 transition-colors hover:bg-black/6 dark:hover:bg-white/10 ${
              widgetsOpen ? 'bg-black/8 dark:bg-white/12' : ''
            }`}
          >
            <CloudSun className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
            <div className="flex flex-col items-start leading-tight text-left">
              <span className="text-[11.5px] font-semibold tabular-nums">28°C</span>
              <span className="text-[10px] text-slate-600 dark:text-slate-300">Mostly sunny</span>
            </div>
          </button>
        </div>

        {/* Center Zone: Start, Search Pill, Task View, Pinned & Running Apps */}
        <div
          className={`flex items-center gap-1 ${
            settings.taskbarAlign === 'left' ? 'mr-auto ml-2' : 'mx-auto'
          }`}
        >
          {/* Start Button */}
          <button
            type="button"
            aria-label="Start"
            title="Start (Right-click for quick tools)"
            onClick={() => {
              setSearchMode(false);
              toggleOverlay(setStartOpen, startOpen);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              closeAllOverlays();
              setStartContextOpen(true);
            }}
            className={`flex h-[38px] w-[38px] items-center justify-center rounded-[5px] transition-all active:scale-90 hover:bg-black/6 dark:hover:bg-white/10 ${
              startOpen ? 'bg-black/10 dark:bg-white/12' : ''
            }`}
          >
            <Win11StartIcon className="w-[22px] h-[22px]" />
          </button>

          {/* Exact Windows 11 Search Pill */}
          <button
            type="button"
            aria-label="Search"
            onClick={() => (startOpen ? setStartOpen(false) : openStartWithSearch())}
            className="flex h-[32px] w-[156px] items-center gap-2 rounded-full border border-slate-300/80 dark:border-white/14 bg-white/75 dark:bg-white/10 px-3 text-[12px] text-slate-600 dark:text-slate-300 transition-colors hover:bg-white dark:hover:bg-white/16"
          >
            <Search className="w-3.5 h-3.5 shrink-0 opacity-85" />
            <span className="truncate">
              {settings.language === 'hi' ? 'खोजें' : 'Search'}
            </span>
          </button>

          {/* Exact Windows 11 Task View Button */}
          <button
            type="button"
            aria-label="Task View"
            title="Task View"
            onClick={() => toggleOverlay(setTaskViewOpen, taskViewOpen)}
            className={`flex h-[38px] w-[38px] items-center justify-center rounded-[5px] transition-colors hover:bg-black/6 dark:hover:bg-white/10 ${
              taskViewOpen ? 'bg-black/10 dark:bg-white/12' : ''
            }`}
          >
            <Win11TaskViewIcon className="w-[19px] h-[19px]" />
          </button>

          {/* Pinned & Active App Icons with Live Hover Thumbnails */}
          <div className="flex items-center gap-1">
            {taskbarApps.map((appId) => {
              const matching = windows.filter((w) => w.appId === appId);
              const isOpen = matching.length > 0;
              const isFocused = matching.some((w) => w.id === activeWindowId && !w.isMinimized);
              const meta = APP_CATALOG.find((a) => a.id === appId);

              return (
                <div
                  key={appId}
                  className="relative"
                  onMouseEnter={() => isOpen && setHoveredApp(appId)}
                  onMouseLeave={() => setHoveredApp(null)}
                >
                  {/* Hover Preview Card */}
                  {hoveredApp === appId && isOpen && (
                    <div className="win-acrylic win-window-shadow absolute bottom-[48px] left-1/2 -translate-x-1/2 z-[85] flex gap-2 rounded-lg border border-slate-300/70 dark:border-white/14 p-2">
                      {matching.map((w) => (
                        <div
                          key={w.id}
                          onClick={() => {
                            focusWindow(w.id);
                            setHoveredApp(null);
                          }}
                          className="w-36 cursor-pointer rounded-md bg-white/70 dark:bg-white/8 p-2 hover:bg-white dark:hover:bg-white/14 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <AppIcon appId={w.appId} className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate text-[10.5px] font-medium">{w.title}</span>
                            </div>
                            <button
                              type="button"
                              aria-label="Close window"
                              onClick={(e) => {
                                e.stopPropagation();
                                closeWindow(w.id);
                              }}
                              className="rounded p-0.5 hover:bg-rose-600 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex h-16 items-center justify-center rounded bg-slate-900/10 dark:bg-black/35">
                            <AppIcon appId={w.appId} className="w-8 h-8 opacity-90" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    title={meta ? (settings.language === 'hi' ? meta.nameHi : meta.name) : appId}
                    onClick={() => handleTaskbarAppClick(appId)}
                    className={`relative flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[5px] transition-all active:scale-90 hover:bg-black/6 dark:hover:bg-white/10 ${
                      isFocused
                        ? 'bg-white/60 dark:bg-white/10 border border-slate-300/50 dark:border-white/10'
                        : isOpen
                          ? 'bg-white/30 dark:bg-white/[0.04]'
                          : ''
                    }`}
                  >
                    <AppIcon appId={appId} className="w-[23px] h-[23px]" />
                    {isOpen && (
                      <span
                        className={`absolute bottom-[2px] h-[3px] rounded-full transition-all ${
                          isFocused ? 'w-4 bg-win-accent' : 'w-1.5 bg-slate-500 dark:bg-slate-400'
                        }`}
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Zone: Authentic Windows 11 System Tray */}
        <div className="flex items-center gap-0.5 shrink-0">
          {/* Show Hidden Icons Chevron */}
          <button
            type="button"
            aria-label="Show hidden icons"
            title="Show hidden icons"
            onClick={() => toggleOverlay(setHiddenIconsOpen, hiddenIconsOpen)}
            className={`flex h-[36px] w-7 items-center justify-center rounded-[5px] hover:bg-black/6 dark:hover:bg-white/10 ${
              hiddenIconsOpen ? 'bg-black/10 dark:bg-white/12' : ''
            }`}
          >
            <ChevronUp className={`w-3.5 h-3.5 transition-transform ${hiddenIconsOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* 1-Tap Light / Dark Mode Switch */}
          <button
            type="button"
            title={settings.theme === 'dark' ? 'Switch to Light (White) Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light or Dark Mode"
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="flex h-[36px] w-8 items-center justify-center rounded-[5px] hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-700" />
            )}
          </button>

          {/* Quick Touchpad Toggle for Mobile Laptop Control */}
          <button
            type="button"
            title="Virtual Laptop Touchpad"
            onClick={() => setTouchpadOpen((v) => !v)}
            className={`flex h-[36px] w-8 items-center justify-center rounded-[5px] transition-colors ${
              touchpadOpen
                ? 'bg-win-accent text-white dark:text-slate-950'
                : 'hover:bg-black/6 dark:hover:bg-white/10'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>

          {/* Stacked 2-line Language Indicator (ENG / IN) */}
          <button
            type="button"
            title="Switch Language (English / Hindi)"
            onClick={() => updateSettings({ language: settings.language === 'en' ? 'hi' : 'en' })}
            className="flex h-[36px] flex-col items-center justify-center rounded-[5px] px-1.5 leading-[1.05] text-[10px] font-semibold hover:bg-black/6 dark:hover:bg-white/10"
          >
            <span>{settings.language === 'en' ? 'ENG' : 'हिं'}</span>
            <span className="opacity-75">IN</span>
          </button>

          {/* Grouped Quick Settings Pill (Wi-Fi + Volume + Battery) */}
          <button
            type="button"
            aria-label="Quick Settings"
            onClick={() => toggleOverlay(setQuickSettingsOpen, quickSettingsOpen)}
            className={`flex h-[36px] items-center gap-2 rounded-[5px] px-2 transition-colors hover:bg-black/6 dark:hover:bg-white/10 ${
              quickSettingsOpen ? 'bg-black/10 dark:bg-white/12' : ''
            }`}
          >
            {settings.wifi && !settings.airplaneMode ? (
              <Wifi className="w-[15px] h-[15px]" />
            ) : (
              <WifiOff className="w-[15px] h-[15px] opacity-60" />
            )}
            {settings.volume > 0 ? (
              <Volume2 className="w-[15px] h-[15px]" />
            ) : (
              <VolumeX className="w-[15px] h-[15px] opacity-60" />
            )}
            <BatteryCharging className="w-[16px] h-[16px]" />
          </button>

          {/* Clock, Date & Notifications */}
          <button
            type="button"
            aria-label="Clock and Notifications"
            onClick={() => toggleOverlay(setNotifCenterOpen, notifCenterOpen)}
            className={`flex h-[36px] items-center gap-2 rounded-[5px] px-2 text-right transition-colors hover:bg-black/6 dark:hover:bg-white/10 ${
              notifCenterOpen ? 'bg-black/10 dark:bg-white/12' : ''
            }`}
          >
            <div className="flex flex-col items-end leading-[1.15]">
              <span className="text-[11px] font-medium tabular-nums whitespace-nowrap">{timeString}</span>
              <span className="text-[10.5px] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {dateString}
              </span>
            </div>
            {notifications.length > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-win-accent px-1 text-[9.5px] font-bold text-white dark:text-slate-950 tabular-nums">
                {notifications.length}
              </span>
            )}
          </button>

          {/* Show Desktop Thin Edge Sliver */}
          <button
            type="button"
            aria-label="Show desktop"
            title="Show desktop"
            onClick={minimizeAllWindows}
            className="ml-0.5 h-8 w-1.5 border-l border-slate-400/35 hover:bg-black/10 dark:hover:bg-white/15"
          />
        </div>
      </footer>
    </>
  );
};
