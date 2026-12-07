import React from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { t } from '../../data/initialData';
import { AppIcon } from '../AppIcons';

export const TaskView: React.FC = () => {
  const { taskViewOpen, setTaskViewOpen, windows, focusWindow, closeWindow, settings } = useOS();

  return (
    <AnimatePresence>
      {taskViewOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => setTaskViewOpen(false)}
          className="absolute inset-0 bottom-[48px] z-[74] flex flex-col bg-slate-950/65 backdrop-blur-xl p-6 text-white"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">
              {t(settings.language, 'openWindows')} ({windows.length})
            </h2>
            <button
              type="button"
              onClick={() => setTaskViewOpen(false)}
              className="rounded-md bg-white/12 px-3 py-1.5 text-xs font-medium hover:bg-white/20"
            >
              Close
            </button>
          </div>

          {windows.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-300">
              {t(settings.language, 'noOpenWindows')}
            </div>
          ) : (
            <div className="win-scroll grid flex-1 grid-cols-3 gap-4 overflow-y-auto content-start">
              {windows.map((win) => (
                <div
                  key={win.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    focusWindow(win.id);
                    setTaskViewOpen(false);
                  }}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/15 bg-slate-900/75 p-3.5 transition-all hover:border-sky-400/70 hover:bg-slate-800/80"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <AppIcon appId={win.appId} className="w-4 h-4 shrink-0" />
                      <span className="truncate text-xs font-medium">{win.title}</span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Close ${win.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        closeWindow(win.id);
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded bg-white/10 hover:bg-[#c42b1c] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex h-24 items-center justify-center rounded-lg bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10">
                    <AppIcon appId={win.appId} className="w-10 h-10 opacity-90" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Authentic Windows 11 Virtual Desktops Bar */}
          <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setTaskViewOpen(false)}
              className="flex flex-col items-start gap-1 rounded-lg border-2 border-sky-400 bg-white/10 p-2 w-36 text-left"
            >
              <span className="text-[11px] font-medium">Desktop 1</span>
              <div className="h-12 w-full rounded bg-gradient-to-br from-blue-900 to-slate-900" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
