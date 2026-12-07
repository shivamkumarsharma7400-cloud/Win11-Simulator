import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ChevronRight,
  ChevronLeft,
  Power,
  Lock,
  Moon,
  RotateCw,
  PowerOff,
  User,
  Globe,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { APP_CATALOG, t } from '../../data/initialData';
import { AppIcon, TextFileIcon, FolderIcon } from '../AppIcons';

export const StartMenu: React.FC = () => {
  const {
    startOpen,
    setStartOpen,
    searchMode,
    setSearchMode,
    settings,
    installedApps,
    fsItems,
    openApp,
    openFSItem,
    setPowerState,
    triggerRestart,
  } = useOS();

  const [query, setQuery] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);
  const [searchFilter, setSearchFilter] = useState<'all' | 'apps' | 'docs'>('all');
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startOpen) {
      setQuery('');
      setPowerMenuOpen(false);
      setShowAllApps(false);
      if (searchMode) {
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    }
  }, [startOpen, searchMode]);

  const availableApps = useMemo(
    () => APP_CATALOG.filter((a) => installedApps.includes(a.id)),
    [installedApps]
  );

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableApps;
    return availableApps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.nameHi.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [availableApps, query]);

  const recentFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fsItems
      .filter((f) => !f.inTrash && f.type !== 'folder')
      .filter((f) => (!q ? true : f.name.toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 6);
  }, [fsItems, query]);

  return (
    <AnimatePresence>
      {startOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className={`win-acrylic win-window-shadow absolute bottom-[58px] z-[75] flex max-h-[calc(100%-70px)] w-[610px] max-w-[calc(100%-24px)] flex-col overflow-hidden rounded-xl border border-slate-300/70 dark:border-white/14 text-slate-900 dark:text-slate-100 ${
            settings.taskbarAlign === 'left' ? 'left-3' : 'left-1/2 -translate-x-1/2'
          }`}
        >
          {/* Top Search Pill */}
          <div className="px-6 pt-5 pb-3">
            <div className="flex items-center gap-2.5 rounded-full border border-slate-300/80 dark:border-white/14 bg-white/85 dark:bg-[#1f2128]/90 px-4 py-2 shadow-xs focus-within:border-win-accent">
              <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value && !searchMode) setSearchMode(true);
                }}
                placeholder={t(settings.language, 'searchPlaceholder')}
                className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400"
              />
            </div>

            {searchMode && (
              <div className="mt-3 flex items-center gap-4 border-b border-slate-300/50 dark:border-white/10 pb-2 text-xs font-medium">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'apps' as const, label: 'Apps' },
                  { id: 'docs' as const, label: 'Documents' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchFilter(tab.id)}
                    className={`pb-1 transition-colors border-b-2 ${
                      searchFilter === tab.id
                        ? 'border-[var(--win-accent)] text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="win-scroll flex-1 overflow-y-auto px-6 pb-4">
            {searchMode ? (
              <div className="space-y-4">
                {(searchFilter === 'all' || searchFilter === 'apps') && (
                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {query ? 'Best match' : 'Top apps'}
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {filteredApps.slice(0, 10).map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openApp(app.id)}
                          className="flex flex-col items-center gap-1.5 rounded-lg border border-slate-200/70 dark:border-white/8 bg-white/55 dark:bg-white/[0.05] p-2.5 text-center hover:bg-white dark:hover:bg-white/12 transition-colors"
                        >
                          <AppIcon appId={app.id} className="w-8 h-8" />
                          <span className="w-full truncate text-[11px] font-medium">
                            {settings.language === 'hi' ? app.nameHi : app.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(searchFilter === 'all' || searchFilter === 'docs') && (
                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Documents & Files
                    </div>
                    <div className="space-y-1">
                      {recentFiles.map((file) => (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => openFSItem(file)}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <TextFileIcon className="w-6 h-6 shrink-0" />
                          <span className="truncate text-xs font-medium">{file.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => openApp('edge', { initialUrl: `google://${query.trim()}` })}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-slate-300/70 dark:border-white/12 bg-white/60 dark:bg-white/6 px-3.5 py-2.5 text-xs font-medium hover:bg-white dark:hover:bg-white/12"
                  >
                    <Globe className="w-4 h-4 text-[#4285F4]" />
                    <span>Search Google for &quot;{query.trim()}&quot; in Chrome</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Pinned / All Apps Header */}
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {showAllApps ? t(settings.language, 'allApps') : t(settings.language, 'pinned')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAllApps((v) => !v)}
                    className="flex items-center gap-1 rounded-[5px] border border-slate-300/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium hover:bg-white dark:hover:bg-white/12 transition-colors"
                  >
                    {showAllApps ? (
                      <>
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>{t(settings.language, 'back')}</span>
                      </>
                    ) : (
                      <>
                        <span>{t(settings.language, 'allApps')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {showAllApps ? (
                  <div className="space-y-0.5">
                    {[...availableApps]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openApp(app.id)}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/8 transition-colors"
                        >
                          <AppIcon appId={app.id} className="w-6 h-6 shrink-0" />
                          <span className="text-xs font-medium">
                            {settings.language === 'hi' ? app.nameHi : app.name}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <>
                    {/* Authentic 6-column Windows 11 Pinned Grid */}
                    <div className="grid grid-cols-6 gap-1">
                      {availableApps.map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => openApp(app.id)}
                          className="flex flex-col items-center gap-1.5 rounded-lg px-1.5 py-2.5 text-center transition-all hover:bg-black/6 dark:hover:bg-white/10 active:scale-95"
                        >
                          <AppIcon appId={app.id} className="w-8 h-8" />
                          <span className="w-full truncate text-[11px] font-medium leading-tight">
                            {settings.language === 'hi' ? app.nameHi : app.name}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Recommended Section */}
                    <div className="mt-5">
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {t(settings.language, 'recommended')}
                        </h3>
                        <button
                          type="button"
                          onClick={() => openApp('explorer', { folderId: 'root-documents' })}
                          className="flex items-center gap-1 rounded-[5px] border border-slate-300/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium hover:bg-white dark:hover:bg-white/12"
                        >
                          <span>More</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {recentFiles.slice(0, 4).map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => openFSItem(file)}
                            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
                          >
                            {file.type === 'image' && file.imageUrl ? (
                              <img
                                src={file.imageUrl}
                                alt={file.name}
                                referrerPolicy="no-referrer"
                                className="h-7 w-7 rounded object-cover shrink-0"
                              />
                            ) : file.type === 'folder' ? (
                              <FolderIcon className="w-7 h-7 shrink-0" />
                            ) : (
                              <TextFileIcon className="w-7 h-7 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-[11.5px] font-medium">{file.name}</div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                Recently opened
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* Exact Windows 11 Tinted Footer */}
          <div className="relative flex h-[54px] shrink-0 items-center justify-between border-t border-slate-300/60 dark:border-white/10 bg-black/[0.04] dark:bg-black/28 px-8">
            <button
              type="button"
              onClick={() => openApp('settings', { settingsTab: 'system' })}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-win-accent text-white dark:text-slate-950">
                <User className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium">{settings.userName}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Power"
                onClick={() => setPowerMenuOpen((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
              >
                <Power className="w-4 h-4" />
              </button>

              {powerMenuOpen && (
                <div className="win-acrylic win-window-shadow absolute bottom-11 right-0 w-40 rounded-lg border border-slate-300/70 dark:border-white/14 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStartOpen(false);
                      setPowerState('locked');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{t(settings.language, 'lock')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStartOpen(false);
                      setPowerState('sleeping');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>{t(settings.language, 'sleep')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerRestart}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{t(settings.language, 'restart')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStartOpen(false);
                      setPowerState('shutdown');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 hover:bg-black/6 dark:hover:bg-white/10"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>{t(settings.language, 'shutDown')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
