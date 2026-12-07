import React, { useRef, useState } from 'react';
import { GripHorizontal, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useOS } from '../../context/OSContext';

/**
 * Floating Laptop Trackpad + Genuine Windows 11 Cursor
 * Fully calibrated for both standard and auto-rotated 90deg landscape viewports!
 */
export const VirtualTouchpad: React.FC = () => {
  const { touchpadOpen, setTouchpadOpen, viewport, toStageCoords, toClientCoords } = useOS();

  const [cursor, setCursor] = useState({ x: 320, y: 220 });
  const [padPos, setPadPos] = useState({ x: 24, y: 280 });
  const [clicking, setClicking] = useState(false);

  const trackRef = useRef<{ lastX: number; lastY: number; moved: boolean; startTime: number } | null>(null);
  const padDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!touchpadOpen) return null;

  const dispatchAtCursor = (button: 'left' | 'right' | 'double') => {
    setClicking(true);
    window.setTimeout(() => setClicking(false), 110);

    const client = toClientCoords(cursor.x, cursor.y);
    const el = document.elementFromPoint(client.x, client.y) as HTMLElement | null;
    if (!el) return;

    if (button === 'right') {
      el.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: client.x,
          clientY: client.y,
          button: 2,
        })
      );
      return;
    }

    el.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: client.x, clientY: client.y })
    );
    el.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: client.x, clientY: client.y })
    );
    el.click();

    if (button === 'double') {
      el.dispatchEvent(
        new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: client.x, clientY: client.y })
      );
    }

    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.focus();
    }
  };

  const scrollAtCursor = (deltaY: number) => {
    const client = toClientCoords(cursor.x, cursor.y);
    let el = document.elementFromPoint(client.x, client.y) as HTMLElement | null;
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight) {
        el.scrollBy({ top: deltaY, behavior: 'smooth' });
        return;
      }
      el = el.parentElement;
    }
  };

  const handleTrackPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pos = toStageCoords(e.clientX, e.clientY);
    trackRef.current = { lastX: pos.x, lastY: pos.y, moved: false, startTime: Date.now() };
  };

  const handleTrackPointerMove = (e: React.PointerEvent) => {
    if (!trackRef.current) return;
    const pos = toStageCoords(e.clientX, e.clientY);
    const dx = (pos.x - trackRef.current.lastX) * 1.65;
    const dy = (pos.y - trackRef.current.lastY) * 1.65;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
      trackRef.current.moved = true;
    }
    trackRef.current.lastX = pos.x;
    trackRef.current.lastY = pos.y;

    setCursor((prev) => ({
      x: Math.max(4, Math.min(viewport.stageWidth - 6, prev.x + dx)),
      y: Math.max(4, Math.min(viewport.stageHeight - 6, prev.y + dy)),
    }));
  };

  const handleTrackPointerUp = () => {
    if (trackRef.current && !trackRef.current.moved && Date.now() - trackRef.current.startTime < 260) {
      dispatchAtCursor('left');
    }
    trackRef.current = null;
  };

  const handlePadDragStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pos = toStageCoords(e.clientX, e.clientY);
    padDragRef.current = { startX: pos.x, startY: pos.y, origX: padPos.x, origY: padPos.y };
  };

  const handlePadDragMove = (e: React.PointerEvent) => {
    if (!padDragRef.current) return;
    const pos = toStageCoords(e.clientX, e.clientY);
    const nx = padDragRef.current.origX + (pos.x - padDragRef.current.startX);
    const ny = padDragRef.current.origY + (pos.y - padDragRef.current.startY);
    setPadPos({
      x: Math.max(8, Math.min(viewport.stageWidth - 252, nx)),
      y: Math.max(8, Math.min(viewport.stageHeight - 235, ny)),
    });
  };

  const handlePadDragEnd = () => {
    padDragRef.current = null;
  };

  return (
    <>
      {/* Virtual Windows 11 Arrow Cursor */}
      <div
        style={{ transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)` }}
        className="pointer-events-none absolute left-0 top-0 z-[999]"
      >
        <svg
          width="22"
          height="26"
          viewBox="0 0 22 26"
          fill="none"
          className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] transition-transform duration-75 ${
            clicking ? 'scale-90' : 'scale-100'
          }`}
        >
          <path
            d="M2 2L2 21L7.2 16.4L10.8 23.5L13.8 22L10.2 14.9L17.5 14.5L2 2Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Floating Laptop Trackpad Deck */}
      <div
        style={{ left: padPos.x, top: padPos.y }}
        onClick={(e) => e.stopPropagation()}
        className="win-acrylic win-window-shadow absolute z-[90] w-[244px] overflow-hidden rounded-xl border border-slate-300/80 dark:border-white/18 text-slate-900 dark:text-slate-100"
      >
        <div
          onPointerDown={handlePadDragStart}
          onPointerMove={handlePadDragMove}
          onPointerUp={handlePadDragEnd}
          className="flex h-8 cursor-grab items-center justify-between border-b border-slate-300/60 dark:border-white/10 bg-black/[0.04] dark:bg-white/[0.04] px-2.5 touch-none active:cursor-grabbing"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            <GripHorizontal className="w-3.5 h-3.5 opacity-70" />
            <span>Laptop Touchpad</span>
          </div>
          <button
            type="button"
            onClick={() => setTouchpadOpen(false)}
            aria-label="Close touchpad"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/15"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex">
          <div
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            className="flex h-[108px] flex-1 flex-col items-center justify-center bg-slate-900/[0.04] dark:bg-slate-950/45 text-[11px] text-slate-500 dark:text-slate-400 touch-none select-none"
          >
            <span>Drag to move cursor</span>
            <span className="text-[10px] opacity-70">Tap to click</span>
          </div>

          <div className="flex w-9 flex-col border-l border-slate-300/60 dark:border-white/10">
            <button
              type="button"
              onClick={() => scrollAtCursor(-140)}
              aria-label="Scroll up"
              className="flex flex-1 items-center justify-center hover:bg-black/8 dark:hover:bg-white/10"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollAtCursor(140)}
              aria-label="Scroll down"
              className="flex flex-1 items-center justify-center border-t border-slate-300/60 dark:border-white/10 hover:bg-black/8 dark:hover:bg-white/10"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-slate-300/60 dark:border-white/10 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => dispatchAtCursor('left')}
            className="h-9 hover:bg-black/8 dark:hover:bg-white/10 active:bg-win-accent active:text-white transition-colors"
          >
            Left
          </button>
          <button
            type="button"
            onClick={() => dispatchAtCursor('double')}
            className="h-9 border-x border-slate-300/60 dark:border-white/10 hover:bg-black/8 dark:hover:bg-white/10 active:bg-win-accent active:text-white transition-colors"
          >
            2× Click
          </button>
          <button
            type="button"
            onClick={() => dispatchAtCursor('right')}
            className="h-9 hover:bg-black/8 dark:hover:bg-white/10 active:bg-win-accent active:text-white transition-colors"
          >
            Right
          </button>
        </div>
      </div>
    </>
  );
};
