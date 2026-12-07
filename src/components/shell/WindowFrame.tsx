import React, { useMemo, useRef, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useOS } from '../../context/OSContext';
import { AppIcon } from '../AppIcons';
import { SnapZone, WindowInstance } from '../../types/os';

interface WindowFrameProps {
  win: WindowInstance;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({ win, children }) => {
  const {
    activeWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    snapWindow,
    moveWindow,
    resizeWindow,
    viewport,
    toStageCoords,
  } = useOS();

  const [showSnapMenu, setShowSnapMenu] = useState(false);
  const snapTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const isActive = activeWindowId === win.id;

  const computedGeometry = useMemo<React.CSSProperties>(() => {
    const taskbarH = 48;
    const availH = `calc(100% - ${taskbarH}px)`;
    const halfH = `calc((100% - ${taskbarH}px) / 2)`;

    if (win.isMaximized) {
      return { left: 0, top: 0, width: '100%', height: availH };
    }
    switch (win.snapZone) {
      case 'left':
        return { left: 0, top: 0, width: '50%', height: availH };
      case 'right':
        return { left: '50%', top: 0, width: '50%', height: availH };
      case 'left-wide':
        return { left: 0, top: 0, width: '65%', height: availH };
      case 'right-narrow':
        return { left: '65%', top: 0, width: '35%', height: availH };
      case 'top-left':
        return { left: 0, top: 0, width: '50%', height: halfH };
      case 'top-right':
        return { left: '50%', top: 0, width: '50%', height: halfH };
      case 'bottom-left':
        return { left: 0, top: halfH, width: '50%', height: halfH };
      case 'bottom-right':
        return { left: '50%', top: halfH, width: '50%', height: halfH };
      default:
        return {
          left: win.x,
          top: win.y,
          width: win.width,
          height: win.height,
        };
    }
  }, [win.height, win.isMaximized, win.snapZone, win.width, win.x, win.y]);

  if (win.isMinimized) return null;

  const startDrag = (clientX: number, clientY: number) => {
    focusWindow(win.id);
    const startPos = toStageCoords(clientX, clientY);
    const origX = win.isMaximized ? Math.max(16, startPos.x - win.width / 2) : win.x;
    const origY = win.isMaximized ? 10 : win.y;
    dragRef.current = { startX: startPos.x, startY: startPos.y, origX, origY };

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const cur = toStageCoords(ev.clientX, ev.clientY);
      const dx = cur.x - dragRef.current.startX;
      const dy = cur.y - dragRef.current.startY;
      const nx = Math.max(-win.width + 120, Math.min(viewport.stageWidth - 120, dragRef.current.origX + dx));
      const ny = Math.max(0, Math.min(viewport.stageHeight - 86, dragRef.current.origY + dy));
      moveWindow(win.id, nx, ny);
    };

    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    focusWindow(win.id);
    const startPos = toStageCoords(e.clientX, e.clientY);
    resizeRef.current = {
      startX: startPos.x,
      startY: startPos.y,
      origW: win.width,
      origH: win.height,
    };

    const onMove = (ev: PointerEvent) => {
      if (!resizeRef.current) return;
      const cur = toStageCoords(ev.clientX, ev.clientY);
      const nw = resizeRef.current.origW + (cur.x - resizeRef.current.startX);
      const nh = resizeRef.current.origH + (cur.y - resizeRef.current.startY);
      resizeWindow(
        win.id,
        Math.min(viewport.stageWidth - 12, nw),
        Math.min(viewport.stageHeight - 54, nh)
      );
    };

    const onUp = () => {
      resizeRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSnapHoverIn = () => {
    if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => setShowSnapMenu(true), 220);
  };

  const handleSnapHoverOut = () => {
    if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => setShowSnapMenu(false), 180);
  };

  const chooseSnap = (zone: SnapZone) => {
    snapWindow(win.id, zone);
    setShowSnapMenu(false);
  };

  const isEdgeToEdge = win.isMaximized || win.snapZone !== 'none';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      style={{ ...computedGeometry, zIndex: win.zIndex }}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.id);
      }}
      onClick={(e) => e.stopPropagation()}
      className={`win-mica absolute flex flex-col overflow-hidden border transition-shadow ${
        isEdgeToEdge
          ? 'rounded-none border-transparent'
          : 'rounded-lg border-slate-400/50 dark:border-white/15'
      } ${isActive ? 'win-window-shadow' : 'shadow-lg opacity-98'}`}
    >
      {/* Authentic 34px Windows 11 Title Bar */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          startDrag(e.clientX, e.clientY);
        }}
        onDoubleClick={() => toggleMaximizeWindow(win.id)}
        className="flex h-[34px] shrink-0 items-center justify-between border-b border-slate-200/80 dark:border-white/8 bg-white/45 dark:bg-white/[0.02] pl-3 pr-0 select-none touch-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AppIcon appId={win.appId} className="w-4 h-4 shrink-0" />
          <span className="truncate text-[12px] font-medium text-slate-800 dark:text-slate-100">
            {win.title}
          </span>
        </div>

        {/* Exact 46px Windows 11 Caption Controls */}
        <div className="relative flex h-full items-center shrink-0">
          <button
            type="button"
            aria-label="Minimize"
            onClick={() => minimizeWindow(win.id)}
            className="flex h-full w-[46px] items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <div
            className="relative h-full"
            onMouseEnter={handleSnapHoverIn}
            onMouseLeave={handleSnapHoverOut}
          >
            <button
              type="button"
              aria-label={win.isMaximized ? 'Restore' : 'Maximize'}
              onClick={() => toggleMaximizeWindow(win.id)}
              className="flex h-full w-[46px] items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-black/6 dark:hover:bg-white/10 transition-colors"
            >
              {win.isMaximized ? (
                <Copy className="w-3 h-3 rotate-180" />
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>

            {showSnapMenu && (
              <div
                onMouseEnter={handleSnapHoverIn}
                onMouseLeave={handleSnapHoverOut}
                className="win-acrylic win-window-shadow absolute right-0 top-[34px] z-50 grid w-56 grid-cols-2 gap-2 rounded-lg border border-slate-300/70 dark:border-white/14 p-2.5"
              >
                <div className="grid grid-cols-2 gap-1 h-11">
                  <button
                    type="button"
                    title="Snap Left"
                    onClick={() => chooseSnap('left')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                  <button
                    type="button"
                    title="Snap Right"
                    onClick={() => chooseSnap('right')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 h-11">
                  <button
                    type="button"
                    title="Snap Left Wide"
                    onClick={() => chooseSnap('left-wide')}
                    className="col-span-2 rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                  <button
                    type="button"
                    title="Snap Right Narrow"
                    onClick={() => chooseSnap('right-narrow')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                </div>

                <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-1 h-12">
                  <button
                    type="button"
                    title="Top Left"
                    onClick={() => chooseSnap('top-left')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                  <button
                    type="button"
                    title="Top Right"
                    onClick={() => chooseSnap('top-right')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                  <button
                    type="button"
                    title="Bottom Left"
                    onClick={() => chooseSnap('bottom-left')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                  <button
                    type="button"
                    title="Bottom Right"
                    onClick={() => chooseSnap('bottom-right')}
                    className="rounded border border-slate-400/50 bg-slate-500/20 hover:bg-win-accent hover:border-win-accent transition-colors"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={() => closeWindow(win.id)}
            className="flex h-full w-[46px] items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-[#c42b1c] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* App Content Body */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-white/80 dark:bg-[#1c1f26]/95 text-slate-900 dark:text-slate-100">
        {children}
      </div>

      {/* Bottom-Right Resize Handle */}
      {!isEdgeToEdge && (
        <div
          onPointerDown={startResize}
          className="absolute bottom-0 right-0 z-20 h-4 w-4 cursor-nwse-resize"
          title="Resize window"
        />
      )}
    </motion.div>
  );
};
