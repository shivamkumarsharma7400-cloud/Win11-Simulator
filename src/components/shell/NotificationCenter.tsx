import React, { useMemo, useState } from 'react';
import { Bell, ChevronUp, ChevronDown, X, Play, Minus, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { t } from '../../data/initialData';
import { AppIcon } from '../AppIcons';

export const NotificationCenter: React.FC = () => {
  const {
    notifCenterOpen,
    notifications,
    clearNotifications,
    toast,
    dismissToast,
    settings,
    openApp,
    pushNotification,
  } = useOS();

  const today = useMemo(() => new Date(), []);
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [focusMins, setFocusMins] = useState(30);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewMonth, viewYear]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString(
      settings.language === 'hi' ? 'hi-IN' : 'en-US',
      { month: 'long', year: 'numeric' }
    );
  }, [viewMonth, viewYear, settings.language]);

  const fullDateHeader = useMemo(() => {
    return today.toLocaleDateString(settings.language === 'hi' ? 'hi-IN' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, [today, settings.language]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <>
      {/* Live Toast Banner */}
      <AnimatePresence>
        {toast && !notifCenterOpen && (
          <motion.div
            initial={{ opacity: 0, x: 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 36 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="win-acrylic win-window-shadow absolute bottom-[58px] right-3 z-[78] flex w-[336px] items-start gap-3 rounded-xl border border-slate-300/70 dark:border-white/14 p-3.5 text-slate-900 dark:text-slate-100"
          >
            {toast.appId ? (
              <AppIcon appId={toast.appId} className="w-6 h-6 shrink-0 mt-0.5" />
            ) : (
              <Bell className="w-5 h-5 shrink-0 mt-0.5 text-win-accent" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold">{toast.title}</div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded-md p-1 hover:bg-black/8 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification + Calendar + Focus Flyout */}
      <AnimatePresence>
        {notifCenterOpen && (
          <motion.div
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 32 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-[58px] right-3 z-[75] flex max-h-[calc(100%-70px)] w-[336px] flex-col gap-2.5 text-slate-900 dark:text-slate-100"
          >
            {/* Notifications Card */}
            <div className="win-acrylic win-window-shadow flex max-h-[200px] flex-col overflow-hidden rounded-xl border border-slate-300/70 dark:border-white/14">
              <div className="flex items-center justify-between border-b border-slate-300/50 dark:border-white/10 px-4 py-2.5">
                <span className="text-xs font-semibold">{t(settings.language, 'notifications')}</span>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="rounded-[5px] bg-white/60 dark:bg-white/8 px-2 py-1 text-[11px] font-medium hover:bg-white dark:hover:bg-white/14"
                  >
                    {t(settings.language, 'clearAll')}
                  </button>
                )}
              </div>

              <div className="win-scroll flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {t(settings.language, 'noNotifications')}
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => n.appId && openApp(n.appId)}
                      className="flex w-full items-start gap-2.5 rounded-lg bg-white/55 dark:bg-white/6 p-2 text-left hover:bg-white/85 dark:hover:bg-white/10 transition-colors"
                    >
                      {n.appId ? (
                        <AppIcon appId={n.appId} className="w-5 h-5 shrink-0 mt-0.5" />
                      ) : (
                        <Bell className="w-4 h-4 shrink-0 mt-0.5 text-win-accent" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11.5px] font-semibold">{n.title}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {new Date(n.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                          {n.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Calendar + Focus Card */}
            <div className="win-acrylic win-window-shadow overflow-hidden rounded-xl border border-slate-300/70 dark:border-white/14">
              <div className="border-b border-slate-300/50 dark:border-white/10 bg-black/[0.03] dark:bg-black/20 px-4 py-2.5 text-xs font-medium">
                {fullDateHeader}
              </div>

              <div className="px-4 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold">{monthLabel}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={prevMonth}
                      aria-label="Previous month"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={nextMonth}
                      aria-label="Next month"
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[10.5px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <div key={d} className="py-0.5">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[11.5px] tabular-nums">
                  {calendarDays.map((day, idx) => {
                    const isToday =
                      day !== null &&
                      day === today.getDate() &&
                      viewMonth === today.getMonth() &&
                      viewYear === today.getFullYear();
                    return (
                      <div
                        key={idx}
                        className={`flex h-7 items-center justify-center rounded-full ${
                          isToday
                            ? 'bg-win-accent font-semibold text-white dark:text-slate-950'
                            : day
                              ? 'hover:bg-black/6 dark:hover:bg-white/10'
                              : ''
                        }`}
                      >
                        {day ?? ''}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Authentic Windows 11 Focus Session Footer */}
              <div className="flex items-center justify-between border-t border-slate-300/50 dark:border-white/10 bg-black/[0.03] dark:bg-black/22 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFocusMins((m) => Math.max(5, m - 5))}
                    aria-label="Decrease focus time"
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/8 dark:hover:bg-white/10"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="tabular-nums font-medium">{focusMins} mins</span>
                  <button
                    type="button"
                    onClick={() => setFocusMins((m) => Math.min(90, m + 5))}
                    aria-label="Increase focus time"
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/8 dark:hover:bg-white/10"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pushNotification('Focus Session', `Started ${focusMins}-minute Focus session.`, 'clock');
                    openApp('clock');
                  }}
                  className="flex items-center gap-1.5 rounded-[5px] border border-slate-300/70 dark:border-white/12 bg-white/75 dark:bg-white/8 px-3 py-1 text-[11px] font-medium hover:bg-white dark:hover:bg-white/14"
                >
                  <Play className="w-3 h-3" />
                  <span>Focus</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
