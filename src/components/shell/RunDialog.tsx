import React, { useState } from 'react';
import { Terminal, X } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { AppId } from '../../types/os';

const COMMAND_MAP: Record<string, AppId> = {
  notepad: 'notepad',
  'notepad.exe': 'notepad',
  calc: 'calculator',
  calculator: 'calculator',
  cmd: 'terminal',
  powershell: 'terminal',
  wt: 'terminal',
  mspaint: 'paint',
  paint: 'paint',
  explorer: 'explorer',
  'explorer.exe': 'explorer',
  msedge: 'edge',
  edge: 'edge',
  chrome: 'edge',
  google: 'edge',
  taskmgr: 'taskmgr',
  'ms-settings:': 'settings',
  settings: 'settings',
  store: 'store',
  clock: 'clock',
  photos: 'photos',
  code: 'codestudio',
};

export const RunDialog: React.FC = () => {
  const { runDialogOpen, setRunDialogOpen, openApp, pushNotification } = useOS();
  const [cmd, setCmd] = useState('notepad');

  if (!runDialogOpen) return null;

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    const key = cmd.trim().toLowerCase();
    const target = COMMAND_MAP[key];
    if (target) {
      setRunDialogOpen(false);
      openApp(target);
    } else {
      pushNotification('Run', `Windows cannot find '${cmd}'. Try notepad, calc, cmd, mspaint, taskmgr, or explorer.`);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="win-mica win-window-shadow absolute bottom-[64px] left-4 z-[88] w-[380px] overflow-hidden rounded-lg border border-slate-300/80 dark:border-white/15 text-slate-900 dark:text-slate-100"
    >
      <div className="flex h-9 items-center justify-between border-b border-slate-200 dark:border-white/10 px-3">
        <span className="text-xs font-semibold">Run</span>
        <button
          type="button"
          onClick={() => setRunDialogOpen(false)}
          aria-label="Close Run dialog"
          className="flex h-6 w-6 items-center justify-center rounded hover:bg-[#c42b1c] hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <form onSubmit={handleRun} className="p-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
            <Terminal className="w-5 h-5" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Type the name of a program or folder (e.g. <code>notepad</code>, <code>calc</code>, <code>cmd</code>, <code>taskmgr</code>, <code>mspaint</code>), and Windows will open it for you.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label htmlFor="win-run-input" className="font-medium shrink-0">
            Open:
          </label>
          <input
            id="win-run-input"
            type="text"
            autoFocus
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            className="flex-1 rounded border border-slate-300 dark:border-white/16 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs outline-none focus:border-win-accent"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="submit"
            className="rounded-md bg-win-accent px-5 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
          >
            OK
          </button>
          <button
            type="button"
            onClick={() => setRunDialogOpen(false)}
            className="rounded-md border border-slate-300 dark:border-white/15 px-4 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};
