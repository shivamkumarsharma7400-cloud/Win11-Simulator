import React from 'react';
import {
  Wifi,
  Bluetooth,
  Plane,
  Battery,
  Sun,
  Moon,
  Volume2,
  MousePointer2,
  Maximize2,
  Minimize2,
  Settings,
  Eye,
  RotateCw,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { t } from '../../data/initialData';

export const QuickSettings: React.FC = () => {
  const {
    quickSettingsOpen,
    setQuickSettingsOpen,
    settings,
    updateSettings,
    touchpadOpen,
    setTouchpadOpen,
    isFullscreen,
    toggleFullscreen,
    openApp,
  } = useOS();

  const tiles = [
    {
      id: 'wifi',
      label: t(settings.language, 'wifi'),
      active: settings.wifi && !settings.airplaneMode,
      icon: Wifi,
      hasChevron: true,
      onClick: () => updateSettings({ wifi: !settings.wifi, airplaneMode: false }),
    },
    {
      id: 'bluetooth',
      label: t(settings.language, 'bluetooth'),
      active: settings.bluetooth && !settings.airplaneMode,
      icon: Bluetooth,
      hasChevron: true,
      onClick: () => updateSettings({ bluetooth: !settings.bluetooth }),
    },
    {
      id: 'airplane',
      label: t(settings.language, 'airplane'),
      active: settings.airplaneMode,
      icon: Plane,
      onClick: () => updateSettings({ airplaneMode: !settings.airplaneMode }),
    },
    {
      id: 'battery',
      label: t(settings.language, 'batterySaver'),
      active: settings.batterySaver,
      icon: Battery,
      onClick: () => updateSettings({ batterySaver: !settings.batterySaver }),
    },
    {
      id: 'nightlight',
      label: t(settings.language, 'nightLight'),
      active: settings.nightLight,
      icon: Eye,
      onClick: () => updateSettings({ nightLight: !settings.nightLight }),
    },
    {
      id: 'theme',
      label: t(settings.language, 'darkMode'),
      active: settings.theme === 'dark',
      icon: settings.theme === 'dark' ? Moon : Sun,
      onClick: () => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }),
    },
    {
      id: 'touchpad',
      label: t(settings.language, 'touchpad'),
      active: touchpadOpen,
      icon: MousePointer2,
      onClick: () => {
        setTouchpadOpen((v) => !v);
        setQuickSettingsOpen(false);
      },
    },
    {
      id: 'fullscreen',
      label: t(settings.language, 'fullscreen'),
      active: isFullscreen,
      icon: isFullscreen ? Minimize2 : Maximize2,
      onClick: toggleFullscreen,
    },
    {
      id: 'landscape',
      label: t(settings.language, 'landscape'),
      active: settings.autoLandscape,
      icon: RotateCw,
      onClick: () => updateSettings({ autoLandscape: !settings.autoLandscape }),
    },
  ];

  return (
    <AnimatePresence>
      {quickSettingsOpen && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="win-acrylic win-window-shadow absolute bottom-[58px] right-3 z-[75] w-[356px] max-w-[calc(100%-24px)] overflow-hidden rounded-xl border border-slate-300/70 dark:border-white/14 text-slate-900 dark:text-slate-100"
        >
          <div className="p-4">
            {/* Exact Windows 11 3-column Action Tile Grid */}
            <div className="grid grid-cols-3 gap-x-3 gap-y-3">
              {tiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div key={tile.id} className="flex flex-col items-center gap-1.5">
                    <button
                      type="button"
                      onClick={tile.onClick}
                      className={`flex h-12 w-full items-center justify-center rounded-md border transition-all active:scale-97 ${
                        tile.active
                          ? 'bg-win-accent border-transparent text-white dark:text-slate-950'
                          : 'border-slate-300/70 dark:border-white/10 bg-white/65 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/12'
                      }`}
                    >
                      <div className="flex w-full items-center justify-center px-2">
                        <Icon className="w-4 h-4 mx-auto" />
                        {tile.hasChevron && (
                          <span className="border-l border-current/20 pl-1.5 opacity-75">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </button>
                    <span className="w-full truncate text-center text-[11px] font-medium">
                      {tile.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Sliders */}
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3">
                <Sun className="w-4 h-4 shrink-0 opacity-85" />
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={settings.brightness}
                  onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
                  aria-label="Brightness"
                  className="h-1 flex-1 cursor-pointer accent-[var(--win-accent)]"
                />
                <span className="w-8 text-right text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                  {settings.brightness}%
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Volume2 className="w-4 h-4 shrink-0 opacity-85" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                  aria-label="Volume"
                  className="h-1 flex-1 cursor-pointer accent-[var(--win-accent)]"
                />
                <span className="w-8 text-right text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                  {settings.volume}%
                </span>
              </div>
            </div>
          </div>

          {/* Tinted Bottom Bar */}
          <div className="flex items-center justify-between border-t border-slate-300/60 dark:border-white/10 bg-black/[0.04] dark:bg-black/28 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Battery className="w-4 h-4" />
              <span className="tabular-nums">92%</span>
            </div>
            <button
              type="button"
              onClick={() => openApp('settings')}
              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10"
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
