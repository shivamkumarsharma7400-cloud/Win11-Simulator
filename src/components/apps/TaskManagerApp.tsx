import React, { useEffect, useState } from 'react';
import { Activity, Cpu, HardDrive, Layers, XCircle } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { AppIcon } from '../AppIcons';

export const TaskManagerApp: React.FC = () => {
  const { windows, closeWindow, focusWindow } = useOS();
  const [tab, setTab] = useState<'processes' | 'performance'>('processes');
  const [selectedWinId, setSelectedWinId] = useState<string | null>(null);
  const [cpuSeries, setCpuSeries] = useState<number[]>(() =>
    Array.from({ length: 24 }, () => 14 + Math.round(Math.random() * 14))
  );
  const [memUsage, setMemUsage] = useState(41);

  useEffect(() => {
    const id = window.setInterval(() => {
      const baseLoad = 10 + windows.length * 4;
      setCpuSeries((prev) => [
        ...prev.slice(1),
        Math.min(96, Math.max(6, baseLoad + Math.round((Math.random() - 0.35) * 14))),
      ]);
      setMemUsage(Math.min(88, 34 + windows.length * 4 + Math.round(Math.random() * 3)));
    }, 1200);
    return () => window.clearInterval(id);
  }, [windows.length]);

  const currentCpu = cpuSeries[cpuSeries.length - 1] ?? 18;
  const sparkPath = cpuSeries
    .map((val, i) => `${(i / (cpuSeries.length - 1)) * 100},${100 - val}`)
    .join(' ');

  return (
    <div className="flex h-full bg-slate-50 dark:bg-[#191c24] text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="flex w-44 shrink-0 flex-col gap-1 border-r border-slate-200 dark:border-white/10 p-2.5">
        <button
          type="button"
          onClick={() => setTab('processes')}
          className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            tab === 'processes' ? 'bg-win-accent-soft text-win-accent font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/8'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Processes</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('performance')}
          className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
            tab === 'performance' ? 'bg-win-accent-soft text-win-accent font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/8'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Performance</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex flex-1 flex-col min-w-0">
        {tab === 'processes' ? (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-4 py-2.5">
              <h2 className="font-display text-sm font-semibold">Processes</h2>
              <button
                type="button"
                disabled={!selectedWinId}
                onClick={() => {
                  if (selectedWinId) {
                    closeWindow(selectedWinId);
                    setSelectedWinId(null);
                  }
                }}
                className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-white/14 bg-white dark:bg-white/8 px-3 py-1 text-xs font-medium hover:bg-rose-600 hover:text-white hover:border-transparent disabled:opacity-40 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>End task</span>
              </button>
            </div>

            <div className="win-scroll flex-1 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 dark:border-white/10 bg-slate-100/90 dark:bg-[#20242e] text-[11px] text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium text-right">Status</th>
                    <th className="px-3 py-2 font-medium text-right">CPU</th>
                    <th className="px-4 py-2 font-medium text-right">Memory</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/6 tabular-nums">
                  {windows.map((w, idx) => {
                    const isSel = selectedWinId === w.id;
                    return (
                      <tr
                        key={w.id}
                        onClick={() => setSelectedWinId(w.id)}
                        onDoubleClick={() => focusWindow(w.id)}
                        className={`cursor-pointer ${
                          isSel ? 'bg-win-accent-soft' : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <td className="px-4 py-2.5 flex items-center gap-2.5 font-medium">
                          <AppIcon appId={w.appId} className="w-4 h-4 shrink-0" />
                          <span className="truncate">{w.title}</span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                          {w.isMinimized ? 'Suspended' : 'Running'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">{(1.4 + (idx % 4) * 0.9).toFixed(1)}%</td>
                        <td className="px-4 py-2.5 text-right font-mono">{(68 + idx * 24).toFixed(1)} MB</td>
                      </tr>
                    );
                  })}
                  <tr className="opacity-75">
                    <td className="px-4 py-2.5 font-medium">Windows Explorer (Shell)</td>
                    <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">System</td>
                    <td className="px-3 py-2.5 text-right font-mono">1.2%</td>
                    <td className="px-4 py-2.5 text-right font-mono">84.6 MB</td>
                  </tr>
                  <tr className="opacity-75">
                    <td className="px-4 py-2.5 font-medium">Desktop Window Manager</td>
                    <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">System</td>
                    <td className="px-3 py-2.5 text-right font-mono">2.1%</td>
                    <td className="px-4 py-2.5 text-right font-mono">112.4 MB</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="win-scroll flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-sky-500" />
                <div>
                  <h2 className="font-display text-base font-bold">CPU</h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Virtual 8-Core Desktop Processor · 3.80 GHz
                  </p>
                </div>
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums text-sky-500">
                {currentCpu}%
              </div>
            </div>

            {/* Live CPU Sparkline */}
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13161e] p-3">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-36 w-full">
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.8"
                  points={sparkPath}
                />
                <polygon
                  fill="rgba(56, 189, 248, 0.16)"
                  points={`0,100 ${sparkPath} 100,100`}
                />
              </svg>
            </div>

            {/* Memory & Disk Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Memory</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums">{memUsage}%</div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {((memUsage / 100) * 16).toFixed(1)} / 16.0 GB DDR5
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Disk 0 (C: NVMe)</span>
                </div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums">3%</div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Active time · SSD</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
