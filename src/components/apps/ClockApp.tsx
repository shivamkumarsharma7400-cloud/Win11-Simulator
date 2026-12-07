import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Flag, Clock, Timer, Hourglass } from 'lucide-react';
import { useOS } from '../../context/OSContext';

type ClockTab = 'world' | 'stopwatch' | 'timer';

export const ClockApp: React.FC = () => {
  const { pushNotification } = useOS();
  const [tab, setTab] = useState<ClockTab>('stopwatch');
  const [now, setNow] = useState(() => new Date());

  // Stopwatch state
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const swRef = useRef<number | null>(null);

  // Timer state
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (swRunning) {
      const start = Date.now() - swMs;
      swRef.current = window.setInterval(() => {
        setSwMs(Date.now() - start);
      }, 30);
    } else if (swRef.current) {
      window.clearInterval(swRef.current);
    }
    return () => {
      if (swRef.current) window.clearInterval(swRef.current);
    };
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          pushNotification('Clock Timer', 'Your countdown timer has finished!', 'clock');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, pushNotification]);

  const formatSw = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  };

  const formatTimer = (total: number) => {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const zones = [
    { city: 'New Delhi', tz: 'Asia/Kolkata' },
    { city: 'London', tz: 'Europe/London' },
    { city: 'New York', tz: 'America/New_York' },
    { city: 'Tokyo', tz: 'Asia/Tokyo' },
  ];

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-[#191d26] text-slate-900 dark:text-slate-100">
      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-white/10 px-4 py-2.5">
        {[
          { id: 'stopwatch' as const, label: 'Stopwatch', icon: Timer },
          { id: 'timer' as const, label: 'Timer', icon: Hourglass },
          { id: 'world' as const, label: 'World Clock', icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'bg-win-accent text-white dark:text-slate-950'
                  : 'hover:bg-black/6 dark:hover:bg-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="win-scroll flex-1 overflow-y-auto p-5">
        {tab === 'stopwatch' && (
          <div className="mx-auto flex max-w-md flex-col items-center">
            <div className="my-6 font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">
              {formatSw(swMs)}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="flex h-12 w-28 items-center justify-center gap-2 rounded-xl bg-win-accent text-sm font-semibold text-white dark:text-slate-950"
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{swRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={!swRunning}
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                className="flex h-12 items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/14 px-4 text-xs font-semibold disabled:opacity-40"
              >
                <Flag className="w-4 h-4" />
                <span>Lap</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                aria-label="Reset stopwatch"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {laps.length > 0 && (
              <div className="mt-6 w-full divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5">
                {laps.map((lap, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-2.5 text-xs font-mono tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">Lap {laps.length - i}</span>
                    <span className="font-semibold">{formatSw(lap)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'timer' && (
          <div className="mx-auto flex max-w-md flex-col items-center">
            <div className="my-6 font-mono text-6xl font-bold tracking-tight tabular-nums">
              {formatTimer(timerSec)}
            </div>
            <div className="mb-5 flex flex-wrap justify-center gap-2">
              {[60, 180, 300, 600, 1500].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(sec);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-white/12 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
                >
                  {sec / 60} min
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={timerSec === 0}
                onClick={() => setTimerRunning((r) => !r)}
                className="flex h-12 w-32 items-center justify-center gap-2 rounded-xl bg-win-accent text-sm font-semibold text-white dark:text-slate-950 disabled:opacity-40"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(300);
                }}
                aria-label="Reset timer"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 dark:border-white/14"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'world' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {zones.map((z) => {
              let formatted = '';
              try {
                formatted = now.toLocaleTimeString('en-US', {
                  timeZone: z.tz,
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });
              } catch {
                formatted = now.toLocaleTimeString();
              }
              return (
                <div
                  key={z.city}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/75 dark:bg-white/5 p-4"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{z.tz}</div>
                  <div className="mt-1 font-display text-base font-semibold">{z.city}</div>
                  <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{formatted}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
