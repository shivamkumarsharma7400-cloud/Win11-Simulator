import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { useOS } from '../../context/OSContext';

type Board = number[][];
const BEST_KEY = 'win11_2048_best_v1';

function createEmptyBoard(): Board {
  return [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
}

function addRandomTile(board: Board): Board {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function initBoard(): Board {
  return addRandomTile(addRandomTile(createEmptyBoard()));
}

function slideRowLeft(row: number[]): { nextRow: number[]; gained: number } {
  const nonZero = row.filter((n) => n !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { nextRow: merged, gained };
}

function transpose(b: Board): Board {
  return b[0].map((_, c) => b.map((row) => row[c]));
}

export const Game2048App: React.FC = () => {
  const { toStageCoords } = useOS();
  const [board, setBoard] = useState<Board>(() => initBoard());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      setBoard((prev) => {
        let working = prev.map((r) => [...r]);
        let gainedTotal = 0;

        if (dir === 'up' || dir === 'down') working = transpose(working);
        if (dir === 'right' || dir === 'down') working = working.map((r) => [...r].reverse());

        const slid = working.map((row) => {
          const { nextRow, gained } = slideRowLeft(row);
          gainedTotal += gained;
          return nextRow;
        });

        let restored = dir === 'right' || dir === 'down' ? slid.map((r) => [...r].reverse()) : slid;
        if (dir === 'up' || dir === 'down') restored = transpose(restored);

        const changed = JSON.stringify(restored) !== JSON.stringify(prev);
        if (!changed) return prev;

        if (gainedTotal > 0) {
          setScore((s) => {
            const ns = s + gainedTotal;
            setBest((b) => {
              const nb = Math.max(b, ns);
              try {
                localStorage.setItem(BEST_KEY, String(nb));
              } catch {
                // ignore
              }
              return nb;
            });
            return ns;
          });
        }
        return addRandomTile(restored);
      });
    },
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') move('left');
      else if (e.key === 'ArrowRight') move('right');
      else if (e.key === 'ArrowUp') move('up');
      else if (e.key === 'ArrowDown') move('down');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const tileStyle = (val: number) => {
    const map: Record<number, string> = {
      0: 'bg-slate-200/70 dark:bg-slate-800/80 text-transparent',
      2: 'bg-amber-50 text-slate-800',
      4: 'bg-amber-100 text-slate-900',
      8: 'bg-orange-300 text-white',
      16: 'bg-orange-400 text-white',
      32: 'bg-orange-500 text-white',
      64: 'bg-rose-500 text-white',
      128: 'bg-amber-400 text-white',
      256: 'bg-amber-500 text-white',
      512: 'bg-yellow-500 text-white',
      1024: 'bg-sky-500 text-white',
      2048: 'bg-emerald-500 text-white',
    };
    return map[val] || 'bg-indigo-600 text-white';
  };

  return (
    <div className="flex h-full flex-col items-center justify-between bg-slate-100 dark:bg-[#161a24] p-4 text-slate-900 dark:text-slate-100">
      <div className="flex w-full max-w-[360px] items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold">2048</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Swipe or use arrow keys</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-white dark:bg-white/8 px-3 py-1.5 text-center">
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Score</div>
            <div className="text-sm font-bold tabular-nums">{score}</div>
          </div>
          <div className="rounded-xl bg-white dark:bg-white/8 px-3 py-1.5 text-center">
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Best</div>
            <div className="text-sm font-bold tabular-nums">{best}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setBoard(initBoard());
              setScore(0);
            }}
            aria-label="New Game"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-win-accent text-white dark:text-slate-950"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Swipeable Board */}
      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = toStageCoords(t.clientX, t.clientY);
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const end = toStageCoords(t.clientX, t.clientY);
          const dx = end.x - touchStartRef.current.x;
          const dy = end.y - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
        }}
        className="grid w-full max-w-[340px] aspect-square grid-cols-4 gap-2 rounded-2xl bg-slate-300/80 dark:bg-slate-900 p-2.5 touch-none select-none"
      >
        {board.flat().map((val, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-center rounded-xl font-display text-xl sm:text-2xl font-bold tabular-nums transition-all ${tileStyle(val)}`}
          >
            {val > 0 ? val : ''}
          </div>
        ))}
      </div>

      {/* Touch Directional Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => move('left')}
          aria-label="Move Left"
          className="flex h-11 w-12 items-center justify-center rounded-xl bg-white dark:bg-white/10 shadow-xs active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => move('up')}
          aria-label="Move Up"
          className="flex h-11 w-12 items-center justify-center rounded-xl bg-white dark:bg-white/10 shadow-xs active:scale-95"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => move('down')}
          aria-label="Move Down"
          className="flex h-11 w-12 items-center justify-center rounded-xl bg-white dark:bg-white/10 shadow-xs active:scale-95"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => move('right')}
          aria-label="Move Right"
          className="flex h-11 w-12 items-center justify-center rounded-xl bg-white dark:bg-white/10 shadow-xs active:scale-95"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
