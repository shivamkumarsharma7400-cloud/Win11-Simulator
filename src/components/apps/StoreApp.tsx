import React, { useState } from 'react';
import { Download, CheckCircle2, Play, Star } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { APP_CATALOG } from '../../data/initialData';
import { AppIcon } from '../AppIcons';
import { AppId } from '../../types/os';

export const StoreApp: React.FC = () => {
  const { installedApps, installApp, openApp } = useOS();
  const [filter, setFilter] = useState<string>('All');
  const [installingId, setInstallingId] = useState<AppId | null>(null);

  const categories = ['All', 'Productivity', 'Developer', 'Creative', 'Entertainment', 'Utilities'];

  const filtered = APP_CATALOG.filter((a) =>
    filter === 'All' ? a.id !== 'store' : a.category === filter
  );

  const handleInstall = (id: AppId) => {
    setInstallingId(id);
    window.setTimeout(() => {
      installApp(id);
      setInstallingId(null);
    }, 900);
  };

  return (
    <div className="win-scroll h-full overflow-y-auto bg-slate-50 dark:bg-[#161922] p-4 sm:p-6 text-slate-900 dark:text-slate-100">
      {/* Featured Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-sky-600 to-indigo-700 p-5 sm:p-7 text-white mb-6">
        <div className="max-w-lg">
          <div className="text-xs font-medium text-sky-100">Featured on Microsoft Store</div>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
            Code Studio & 2048 Classic
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-sky-100/90 leading-relaxed">
            Install live HTML/JS coding tools and classic touch-friendly games directly onto your Windows 11 desktop.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                installedApps.includes('codestudio')
                  ? openApp('codestudio')
                  : handleInstall('codestudio')
              }
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-sky-50"
            >
              {installedApps.includes('codestudio') ? 'Launch Code Studio' : 'Get Code Studio'}
            </button>
            <button
              type="button"
              onClick={() =>
                installedApps.includes('game2048') ? openApp('game2048') : handleInstall('game2048')
              }
              className="rounded-lg bg-white/15 border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
            >
              {installedApps.includes('game2048') ? 'Play 2048' : 'Install 2048'}
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              filter === cat
                ? 'bg-win-accent text-white dark:text-slate-950'
                : 'bg-white dark:bg-white/6 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/12'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* App Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((app) => {
          const isInstalled = installedApps.includes(app.id);
          const isInstalling = installingId === app.id;
          return (
            <div
              key={app.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-4"
            >
              <div className="flex items-start gap-3">
                <AppIcon appId={app.id} className="w-12 h-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{app.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{app.category}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {app.rating}
                    </span>
                    <span>·</span>
                    <span>{app.sizeLabel}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-snug">
                    {app.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/8">
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {isInstalled ? 'Installed' : 'Free'}
                </span>
                {isInstalled ? (
                  <button
                    type="button"
                    onClick={() => openApp(app.id)}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-200/80 dark:bg-white/10 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-white/16"
                  >
                    <Play className="w-3 h-3" />
                    <span>Open</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isInstalling}
                    onClick={() => handleInstall(app.id)}
                    className="flex items-center gap-1.5 rounded-lg bg-win-accent px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-60"
                  >
                    {isInstalling ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Installing...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Get</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
