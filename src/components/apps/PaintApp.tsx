import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pencil,
  PaintBucket,
  Type,
  Eraser,
  Pipette,
  Search,
  Paintbrush,
  Minus,
  Circle,
  Square,
  Triangle,
  Star,
  Heart,
  Diamond,
  ArrowRight,
  Pentagon,
  Undo2,
  Redo2,
  Save,
  ClipboardPaste,
  Scissors,
  Copy,
  Crop,
  RotateCw,
  ChevronDown,
  Download,
  FilePlus,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Grid,
  Ruler,
  Crosshair,
  BoxSelect,
  Check,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';

type PaintTool =
  | 'select'
  | 'pencil'
  | 'fill'
  | 'text'
  | 'eraser'
  | 'picker'
  | 'magnifier'
  | 'brush'
  | 'line'
  | 'oval'
  | 'rect'
  | 'roundRect'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'star'
  | 'heart'
  | 'arrowRight';

type BrushStyle = 'round' | 'calligraphy' | 'airbrush' | 'marker' | 'crayon';

// Exact classic 2x10 Microsoft Paint 20-color palette
const MS_PAINT_COLORS_ROW1 = [
  '#000000',
  '#7f7f7f',
  '#880015',
  '#ed1c24',
  '#ff7f27',
  '#fff200',
  '#22b14c',
  '#00a2e8',
  '#3f48cc',
  '#a349a4',
];

const MS_PAINT_COLORS_ROW2 = [
  '#ffffff',
  '#c3c3c3',
  '#b97a57',
  '#ffaec9',
  '#ffc90e',
  '#efe4b0',
  '#b5e61d',
  '#99d9ea',
  '#7092be',
  '#c8bfe7',
];

const STROKE_SIZES = [1, 3, 5, 8, 14];

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b, 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function floodFillCanvas(ctx: CanvasRenderingContext2D, startX: number, startY: number, fillHex: string) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const x0 = Math.floor(startX);
  const y0 = Math.floor(startY);
  if (x0 < 0 || x0 >= width || y0 < 0 || y0 >= height) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const [fr, fg, fb, fa] = hexToRgba(fillHex);

  const startOffset = (y0 * width + x0) * 4;
  const sr = data[startOffset];
  const sg = data[startOffset + 1];
  const sb = data[startOffset + 2];
  const sa = data[startOffset + 3];

  if (sr === fr && sg === fg && sb === fb && sa === fa) return;

  const tol = 28;
  const matchesStart = (idx: number) =>
    Math.abs(data[idx] - sr) <= tol &&
    Math.abs(data[idx + 1] - sg) <= tol &&
    Math.abs(data[idx + 2] - sb) <= tol;

  const visited = new Uint8Array(width * height);
  const stack: number[] = [x0, y0];

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const p = y * width + x;
    if (visited[p]) continue;
    const idx = p * 4;
    if (!matchesStart(idx)) continue;

    visited[p] = 1;
    data[idx] = fr;
    data[idx + 1] = fg;
    data[idx + 2] = fb;
    data[idx + 3] = fa;

    if (x > 0 && !visited[p - 1]) stack.push(x - 1, y);
    if (x < width - 1 && !visited[p + 1]) stack.push(x + 1, y);
    if (y > 0 && !visited[p - width]) stack.push(x, y - 1);
    if (y < height - 1 && !visited[p + width]) stack.push(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  tool: PaintTool,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fillSolid: boolean
) {
  const w = x2 - x1;
  const h = y2 - y1;
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const rx = Math.abs(w) / 2;
  const ry = Math.abs(h) / 2;

  ctx.beginPath();

  if (tool === 'line') {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    return;
  }

  if (tool === 'rect') {
    ctx.rect(x1, y1, w, h);
  } else if (tool === 'roundRect') {
    const r = Math.min(18, Math.abs(w) / 4, Math.abs(h) / 4);
    const lx = Math.min(x1, x2);
    const ty = Math.min(y1, y2);
    const aw = Math.abs(w);
    const ah = Math.abs(h);
    ctx.moveTo(lx + r, ty);
    ctx.lineTo(lx + aw - r, ty);
    ctx.quadraticCurveTo(lx + aw, ty, lx + aw, ty + r);
    ctx.lineTo(lx + aw, ty + ah - r);
    ctx.quadraticCurveTo(lx + aw, ty + ah, lx + aw - r, ty + ah);
    ctx.lineTo(lx + r, ty + ah);
    ctx.quadraticCurveTo(lx, ty + ah, lx, ty + ah - r);
    ctx.lineTo(lx, ty + r);
    ctx.quadraticCurveTo(lx, ty, lx + r, ty);
    ctx.closePath();
  } else if (tool === 'oval') {
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  } else if (tool === 'triangle') {
    ctx.moveTo(cx, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x1, y2);
    ctx.closePath();
  } else if (tool === 'diamond') {
    ctx.moveTo(cx, y1);
    ctx.lineTo(x2, cy);
    ctx.lineTo(cx, y2);
    ctx.lineTo(x1, cy);
    ctx.closePath();
  } else if (tool === 'pentagon') {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = cx + rx * Math.cos(a);
      const py = cy + ry * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (tool === 'star') {
    for (let i = 0; i < 10; i++) {
      const rFactor = i % 2 === 0 ? 1 : 0.42;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + rx * rFactor * Math.cos(a);
      const py = cy + ry * rFactor * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (tool === 'heart') {
    const topY = Math.min(y1, y2);
    const botY = Math.max(y1, y2);
    const ah = botY - topY;
    const aw = Math.abs(w);
    ctx.moveTo(cx, botY);
    ctx.bezierCurveTo(cx - aw * 0.6, topY + ah * 0.65, cx - aw * 0.5, topY, cx, topY + ah * 0.3);
    ctx.bezierCurveTo(cx + aw * 0.5, topY, cx + aw * 0.6, topY + ah * 0.65, cx, botY);
    ctx.closePath();
  } else if (tool === 'arrowRight') {
    const lx = Math.min(x1, x2);
    const rxEdge = Math.max(x1, x2);
    const ty = Math.min(y1, y2);
    const by = Math.max(y1, y2);
    const aw = rxEdge - lx;
    const ah = by - ty;
    ctx.moveTo(lx, ty + ah * 0.28);
    ctx.lineTo(lx + aw * 0.58, ty + ah * 0.28);
    ctx.lineTo(lx + aw * 0.58, ty);
    ctx.lineTo(rxEdge, cy);
    ctx.lineTo(lx + aw * 0.58, by);
    ctx.lineTo(lx + aw * 0.58, ty + ah * 0.72);
    ctx.lineTo(lx, ty + ah * 0.72);
    ctx.closePath();
  }

  if (fillSolid) ctx.fill();
  ctx.stroke();
}

export const PaintApp: React.FC = () => {
  const { createFSItem, updateSettings, pushNotification, viewport } = useOS();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const [ribbonTab, setRibbonTab] = useState<'home' | 'view'>('home');
  const [openMenu, setOpenMenu] = useState<'file' | 'brushes' | 'size' | 'rotate' | null>(null);

  const [tool, setTool] = useState<PaintTool>('brush');
  const [brushStyle, setBrushStyle] = useState<BrushStyle>('round');
  const [color1, setColor1] = useState('#000000');
  const [color2, setColor2] = useState('#ffffff');
  const [activeColorSlot, setActiveColorSlot] = useState<1 | 2>(1);
  const [lineWidth, setLineWidth] = useState(3);
  const [fillShapes, setFillShapes] = useState(false);

  const [canvasSize, setCanvasSize] = useState({ w: 960, h: 520 });
  const [zoom, setZoom] = useState(100);
  const [showGrid, setShowGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(false);
  const [showStatusBar, setShowStatusBar] = useState(true);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [selection, setSelection] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [copiedDataUrl, setCopiedDataUrl] = useState<string | null>(null);

  // Floating text overlay for Text (A) tool
  const [textOverlay, setTextOverlay] = useState<{ x: number; y: number; value: string } | null>(null);

  // Undo / Redo stacks
  const [history, setHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState(-1);

  const drawingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  const pushHistorySnapshot = useCallback((canvas: HTMLCanvasElement) => {
    const dataUrl = canvas.toDataURL('image/png');
    setHistory((prev) => {
      const sliced = prev.slice(0, histIndex + 1);
      const next = [...sliced.slice(-24), dataUrl];
      setHistIndex(next.length - 1);
      return next;
    });
  }, [histIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const initial = canvas.toDataURL('image/png');
    setHistory([initial]);
    setHistIndex(0);
  }, []);

  const restoreDataUrl = (url: string) => {
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      if (canvas.width !== img.width || canvas.height !== img.height) {
        canvas.width = img.width;
        canvas.height = img.height;
        setCanvasSize({ w: img.width, h: img.height });
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const handleUndo = () => {
    if (histIndex <= 0) return;
    const nextIdx = histIndex - 1;
    setHistIndex(nextIdx);
    restoreDataUrl(history[nextIdx]);
  };

  const handleRedo = () => {
    if (histIndex >= history.length - 1) return;
    const nextIdx = histIndex + 1;
    setHistIndex(nextIdx);
    restoreDataUrl(history[nextIdx]);
  };

  const commitTextOverlay = () => {
    if (!textOverlay) return;
    const val = textOverlay.value.trim();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (val && canvas && ctx) {
      ctx.font = `${Math.max(16, lineWidth * 5)}px "Segoe UI", sans-serif`;
      ctx.fillStyle = color1;
      ctx.textBaseline = 'top';
      ctx.fillText(val, textOverlay.x, textOverlay.y);
      pushHistorySnapshot(canvas);
    }
    setTextOverlay(null);
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if (viewport.isRotatedLandscape) {
      return {
        x: ((e.clientY - rect.top) / rect.height) * canvas.width,
        y: ((rect.right - e.clientX) / rect.width) * canvas.height,
      };
    }
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setOpenMenu(null);
    if (textOverlay) commitTextOverlay();

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pos = getCoords(e);
    setCursorPos({ x: Math.round(pos.x), y: Math.round(pos.y) });

    // Instant click tools
    if (tool === 'fill') {
      floodFillCanvas(ctx, pos.x, pos.y, activeColorSlot === 1 ? color1 : color2);
      pushHistorySnapshot(canvas);
      return;
    }

    if (tool === 'picker') {
      const px = ctx.getImageData(Math.floor(pos.x), Math.floor(pos.y), 1, 1).data;
      const picked = rgbToHex(px[0], px[1], px[2]);
      if (activeColorSlot === 1) setColor1(picked);
      else setColor2(picked);
      setTool('brush');
      return;
    }

    if (tool === 'magnifier') {
      setZoom((z) => (z >= 200 ? 100 : Math.min(200, z + 25)));
      return;
    }

    if (tool === 'text') {
      setTextOverlay({ x: Math.round(pos.x), y: Math.round(pos.y), value: '' });
      window.setTimeout(() => textInputRef.current?.focus(), 20);
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    startPosRef.current = pos;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (tool === 'select') {
      setSelection({ x: pos.x, y: pos.y, w: 0, h: 0 });
      return;
    }

    setSelection(null);
    ctx.save();
    ctx.globalAlpha = tool === 'brush' && brushStyle === 'marker' ? 0.35 : 1;
    ctx.lineCap = tool === 'brush' && brushStyle === 'calligraphy' ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth =
      tool === 'eraser'
        ? Math.max(10, lineWidth * 4)
        : tool === 'pencil'
          ? Math.max(1, Math.min(4, lineWidth))
          : lineWidth;
    ctx.strokeStyle = tool === 'eraser' ? color2 : color1;
    ctx.fillStyle = color2;

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
      ctx.stroke();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = getCoords(e);
    setCursorPos({
      x: Math.max(0, Math.min(canvasSize.w, Math.round(pos.x))),
      y: Math.max(0, Math.min(canvasSize.h, Math.round(pos.y))),
    });

    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (tool === 'select') {
      const x = Math.min(startPosRef.current.x, pos.x);
      const y = Math.min(startPosRef.current.y, pos.y);
      const w = Math.abs(pos.x - startPosRef.current.x);
      const h = Math.abs(pos.y - startPosRef.current.y);
      setSelection({ x, y, w, h });
      return;
    }

    if (tool === 'brush' && brushStyle === 'airbrush') {
      ctx.fillStyle = color1;
      const radius = Math.max(8, lineWidth * 3);
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * radius;
        ctx.fillRect(pos.x + Math.cos(angle) * r, pos.y + Math.sin(angle) * r, 1.4, 1.4);
      }
      return;
    }

    if (tool === 'brush' && brushStyle === 'crayon') {
      ctx.fillStyle = color1;
      const spread = Math.max(3, lineWidth * 1.4);
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(
          pos.x + (Math.random() - 0.5) * spread,
          pos.y + (Math.random() - 0.5) * spread,
          2,
          2
        );
      }
      return;
    }

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      return;
    }

    // Live shape preview
    if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
    }
    ctx.strokeStyle = color1;
    ctx.fillStyle = color2;
    ctx.lineWidth = lineWidth;
    drawShape(ctx, tool, startPosRef.current.x, startPosRef.current.y, pos.x, pos.y, fillShapes);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) ctx.restore();
    if (canvas && tool !== 'select') {
      pushHistorySnapshot(canvas);
    }
  };

  // Image transforms: Rotate 90° CW/CCW, Flip Horizontal/Vertical, Crop
  const transformCanvas = (mode: 'rot90' | 'rot270' | 'flipH' | 'flipV') => {
    setOpenMenu(null);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    tmp.getContext('2d')?.drawImage(canvas, 0, 0);

    if (mode === 'rot90' || mode === 'rot270') {
      const nextW = tmp.height;
      const nextH = tmp.width;
      canvas.width = nextW;
      canvas.height = nextH;
      setCanvasSize({ w: nextW, h: nextH });
      ctx.save();
      ctx.translate(nextW / 2, nextH / 2);
      ctx.rotate(mode === 'rot90' ? Math.PI / 2 : -Math.PI / 2);
      ctx.drawImage(tmp, -tmp.width / 2, -tmp.height / 2);
      ctx.restore();
    } else if (mode === 'flipH') {
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(0, canvas.height);
      ctx.scale(1, -1);
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
    }
    pushHistorySnapshot(canvas);
  };

  const handleCropToSelection = () => {
    if (!selection || selection.w < 10 || selection.h < 10) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = Math.round(selection.w);
    const h = Math.round(selection.h);
    const data = ctx.getImageData(Math.round(selection.x), Math.round(selection.y), w, h);
    canvas.width = w;
    canvas.height = h;
    setCanvasSize({ w, h });
    ctx.putImageData(data, 0, 0);
    setSelection(null);
    pushHistorySnapshot(canvas);
  };

  const handleCopySelection = (cut = false) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const sx = selection && selection.w > 4 ? Math.round(selection.x) : 0;
    const sy = selection && selection.h > 4 ? Math.round(selection.y) : 0;
    const sw = selection && selection.w > 4 ? Math.round(selection.w) : canvas.width;
    const sh = selection && selection.h > 4 ? Math.round(selection.h) : canvas.height;
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    tmp.getContext('2d')?.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    setCopiedDataUrl(tmp.toDataURL('image/png'));
    if (cut) {
      ctx.fillStyle = color2;
      ctx.fillRect(sx, sy, sw, sh);
      setSelection(null);
      pushHistorySnapshot(canvas);
    }
  };

  const handlePasteClipboard = () => {
    if (!copiedDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      ctx.drawImage(img, 16, 16);
      pushHistorySnapshot(canvas);
    };
    img.src = copiedDataUrl;
  };

  const handleNewCanvas = () => {
    setOpenMenu(null);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = 960;
    canvas.height = 520;
    setCanvasSize({ w: 960, h: 520 });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 960, 520);
    setSelection(null);
    pushHistorySnapshot(canvas);
  };

  const handleSaveToPictures = () => {
    setOpenMenu(null);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const name = `Untitled_${new Date().toTimeString().slice(0, 8).replace(/:/g, '-')}.jpg`;
    createFSItem('root-pictures', name, 'image', '', dataUrl);
    pushNotification('Paint', `Saved "${name}" to Pictures.`, 'photos');
  };

  const handleDownloadPng = () => {
    setOpenMenu(null);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'Untitled.png';
    a.click();
  };

  const handleSetAsWallpaper = () => {
    setOpenMenu(null);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    updateSettings({ customWallpaperUrl: dataUrl });
    pushNotification('Paint', 'Applied your Paint artwork as Desktop Background!', 'settings');
  };

  const selectPaletteColor = (hex: string) => {
    if (activeColorSlot === 1) setColor1(hex);
    else setColor2(hex);
    if (tool === 'eraser') setTool('brush');
  };

  const shapeButtons: Array<{
    id: PaintTool;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }> = [
    { id: 'line', icon: Minus, label: 'Line' },
    { id: 'oval', icon: Circle, label: 'Oval' },
    { id: 'rect', icon: Square, label: 'Rectangle' },
    { id: 'roundRect', icon: BoxSelect, label: 'Rounded rectangle' },
    { id: 'triangle', icon: Triangle, label: 'Triangle' },
    { id: 'diamond', icon: Diamond, label: 'Diamond' },
    { id: 'pentagon', icon: Pentagon, label: 'Pentagon' },
    { id: 'arrowRight', icon: ArrowRight, label: 'Right arrow' },
    { id: 'star', icon: Star, label: 'Five-point star' },
    { id: 'heart', icon: Heart, label: 'Heart' },
  ];

  return (
    <div
      onClick={() => setOpenMenu(null)}
      className="flex h-full flex-col bg-[#f5f6f7] dark:bg-[#202020] text-slate-900 dark:text-slate-100 select-none"
    >
      {/* ROW 1: Authentic Microsoft Paint File / Home / View Tab Bar + Quick Access Icons */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-30 flex items-center justify-between border-b border-slate-300/90 dark:border-white/10 bg-[#f5f6f7] dark:bg-[#242424] px-1.5 pt-1 text-[11.5px]"
      >
        <div className="flex items-end gap-0.5">
          {/* Iconic Microsoft Paint Blue File Tab */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'file' ? null : 'file'))}
              className="rounded-t-sm bg-[#0067c0] px-4 py-1 font-medium text-white hover:bg-[#005a9e]"
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-0.5 z-50 w-52 rounded-lg border border-slate-300 dark:border-white/15 p-1 text-[12px]">
                <button
                  type="button"
                  onClick={handleNewCanvas}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <FilePlus className="w-4 h-4 opacity-80" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveToPictures}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <Save className="w-4 h-4 text-[#0067c0] dark:text-[#4cc2ff]" />
                  <span>Save to Pictures</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <Download className="w-4 h-4 opacity-80" />
                  <span>Save as PNG</span>
                </button>
                <div className="my-1 h-px bg-slate-300/70 dark:bg-white/10" />
                <button
                  type="button"
                  onClick={handleSetAsWallpaper}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Set as desktop background</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setRibbonTab('home')}
            className={`rounded-t-sm border border-b-0 px-3.5 py-1 transition-colors ${
              ribbonTab === 'home'
                ? 'border-slate-300 dark:border-white/12 bg-white dark:bg-[#2b2b2b] font-medium -mb-px'
                : 'border-transparent hover:bg-black/5 dark:hover:bg-white/8'
            }`}
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => setRibbonTab('view')}
            className={`rounded-t-sm border border-b-0 px-3.5 py-1 transition-colors ${
              ribbonTab === 'view'
                ? 'border-slate-300 dark:border-white/12 bg-white dark:bg-[#2b2b2b] font-medium -mb-px'
                : 'border-transparent hover:bg-black/5 dark:hover:bg-white/8'
            }`}
          >
            View
          </button>
        </div>

        {/* Quick Access Toolbar (Save / Undo / Redo) */}
        <div className="flex items-center gap-1 pb-0.5 pr-1">
          <button
            type="button"
            onClick={handleSaveToPictures}
            title="Save to Pictures"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/6 dark:hover:bg-white/10"
          >
            <Save className="w-3.5 h-3.5 text-[#0067c0] dark:text-[#4cc2ff]" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={histIndex <= 0}
            title="Undo"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={histIndex >= history.length - 1}
            title="Redo"
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ROW 2: Authentic Microsoft Paint Ribbon (Home / View) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-20 flex items-stretch gap-0 overflow-x-auto no-scrollbar border-b border-slate-300 dark:border-white/10 bg-white dark:bg-[#2b2b2b] px-2 py-1.5 text-[11px]"
      >
        {ribbonTab === 'home' ? (
          <>
            {/* 1. CLIPBOARD GROUP */}
            <div className="flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!copiedDataUrl}
                  onClick={handlePasteClipboard}
                  className="flex flex-col items-center justify-center rounded px-2 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10 disabled:opacity-35"
                >
                  <ClipboardPaste className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                  <span className="mt-0.5 text-[10.5px]">Paste</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => handleCopySelection(true)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
                  >
                    <Scissors className="w-3.5 h-3.5 opacity-75" />
                    <span>Cut</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopySelection(false)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
                  >
                    <Copy className="w-3.5 h-3.5 opacity-75" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Clipboard
              </div>
            </div>

            {/* 2. IMAGE GROUP (Select / Crop / Rotate) */}
            <div className="flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTool('select')}
                  className={`flex flex-col items-center justify-center rounded border px-2 py-1 ${
                    tool === 'select'
                      ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                      : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                  }`}
                >
                  <BoxSelect className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                  <span className="mt-0.5 text-[10.5px]">Select</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={!selection || selection.w < 10}
                    onClick={handleCropToSelection}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#e5f3ff] dark:hover:bg-white/10 disabled:opacity-35"
                  >
                    <Crop className="w-3.5 h-3.5 opacity-80" />
                    <span>Crop</span>
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu((m) => (m === 'rotate' ? null : 'rotate'))}
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Rotate</span>
                      <ChevronDown className="w-2.5 h-2.5 opacity-60" />
                    </button>
                    {openMenu === 'rotate' && (
                      <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-50 w-44 rounded-lg border border-slate-300 dark:border-white/15 p-1 text-[11.5px]">
                        <button
                          type="button"
                          onClick={() => transformCanvas('rot90')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <RotateCw className="w-3.5 h-3.5" /> Rotate right 90°
                        </button>
                        <button
                          type="button"
                          onClick={() => transformCanvas('rot270')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Rotate left 90°
                        </button>
                        <button
                          type="button"
                          onClick={() => transformCanvas('flipV')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <FlipVertical className="w-3.5 h-3.5" /> Flip vertical
                        </button>
                        <button
                          type="button"
                          onClick={() => transformCanvas('flipH')}
                          className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                        >
                          <FlipHorizontal className="w-3.5 h-3.5" /> Flip horizontal
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Image
              </div>
            </div>

            {/* 3. TOOLS GROUP (Classic 2x3 MS Paint Tool Grid) */}
            <div className="flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'pencil', icon: Pencil, title: 'Pencil', color: 'text-amber-600 dark:text-amber-400' },
                    { id: 'fill', icon: PaintBucket, title: 'Fill with color', color: 'text-sky-600 dark:text-sky-400' },
                    { id: 'text', icon: Type, title: 'Text', color: 'text-slate-800 dark:text-white' },
                    { id: 'eraser', icon: Eraser, title: 'Eraser', color: 'text-rose-500' },
                    { id: 'picker', icon: Pipette, title: 'Color picker', color: 'text-indigo-500' },
                    { id: 'magnifier', icon: Search, title: 'Magnifier', color: 'text-slate-600 dark:text-slate-300' },
                  ] as const
                ).map((tItem) => {
                  const Icon = tItem.icon;
                  const active = tool === tItem.id;
                  return (
                    <button
                      key={tItem.id}
                      type="button"
                      title={tItem.title}
                      onClick={() => setTool(tItem.id)}
                      className={`flex h-7 w-7 items-center justify-center rounded border ${
                        active
                          ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                          : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${tItem.color}`} />
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Tools
              </div>
            </div>

            {/* 4. BRUSHES GROUP */}
            <div className="relative flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <button
                type="button"
                onClick={() => {
                  setTool('brush');
                  setOpenMenu((m) => (m === 'brushes' ? null : 'brushes'));
                }}
                className={`flex flex-col items-center justify-center rounded border px-2.5 py-1 ${
                  tool === 'brush'
                    ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                    : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                }`}
              >
                <Paintbrush className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                <span className="mt-0.5 flex items-center gap-0.5 text-[10.5px]">
                  Brushes <ChevronDown className="w-2.5 h-2.5" />
                </span>
              </button>

              {openMenu === 'brushes' && (
                <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-50 w-40 rounded-lg border border-slate-300 dark:border-white/15 p-1 text-[11.5px]">
                  {(
                    [
                      { id: 'round', label: 'Brush' },
                      { id: 'calligraphy', label: 'Calligraphy pen' },
                      { id: 'airbrush', label: 'Airbrush' },
                      { id: 'marker', label: 'Marker' },
                      { id: 'crayon', label: 'Crayon' },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setBrushStyle(b.id);
                        setTool('brush');
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left hover:bg-black/6 dark:hover:bg-white/10"
                    >
                      <span>{b.label}</span>
                      {brushStyle === b.id && <Check className="w-3 h-3 text-[#0078d4]" />}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Brushes
              </div>
            </div>

            {/* 5. SHAPES GROUP (Iconic bordered Shapes Box + Fill Toggle) */}
            <div className="flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <div className="flex items-center gap-1.5">
                <div className="grid grid-cols-5 gap-0.5 rounded border border-slate-300/90 dark:border-white/15 bg-slate-50/70 dark:bg-black/20 p-1">
                  {shapeButtons.map((sh) => {
                    const Icon = sh.icon;
                    const active = tool === sh.id;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        title={sh.label}
                        onClick={() => setTool(sh.id)}
                        className={`flex h-6 w-6 items-center justify-center rounded-sm border ${
                          active
                            ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/40'
                            : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-[#1e40af] dark:text-[#7cc4ff]" />
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => setFillShapes((f) => !f)}
                    className={`rounded border px-2 py-1 text-[10.5px] font-medium ${
                      fillShapes
                        ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                        : 'border-slate-300 dark:border-white/15 hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                    }`}
                  >
                    Fill: {fillShapes ? 'Solid' : 'None'}
                  </button>
                </div>
              </div>
              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Shapes
              </div>
            </div>

            {/* 6. SIZE GROUP */}
            <div className="relative flex shrink-0 flex-col justify-between border-r border-slate-200 dark:border-white/10 pr-2.5 mr-2.5">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'size' ? null : 'size'))}
                className="flex flex-col items-center justify-center rounded px-2 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
              >
                <div className="flex h-6 w-7 flex-col justify-between py-0.5">
                  <span className="h-[1px] w-full bg-current" />
                  <span className="h-[2px] w-full bg-current" />
                  <span className="h-[3px] w-full bg-current" />
                  <span className="h-[4px] w-full bg-current" />
                </div>
                <span className="mt-0.5 flex items-center gap-0.5 text-[10.5px]">
                  Size <ChevronDown className="w-2.5 h-2.5" />
                </span>
              </button>

              {openMenu === 'size' && (
                <div className="win-acrylic win-window-shadow absolute left-0 top-full mt-1 z-50 w-36 rounded-lg border border-slate-300 dark:border-white/15 p-1.5 space-y-1">
                  {STROKE_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setLineWidth(sz);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 ${
                        lineWidth === sz
                          ? 'bg-[#cce8ff] dark:bg-[#0067c0]/40'
                          : 'hover:bg-black/6 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        style={{ height: Math.min(10, sz) }}
                        className="flex-1 rounded-full bg-slate-900 dark:bg-white"
                      />
                      <span className="text-[10.5px] tabular-nums">{sz}px</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Size
              </div>
            </div>

            {/* 7. COLORS GROUP (Color 1 + Color 2 + 2x10 Classic Swatch Grid + Edit Colors) */}
            <div className="flex shrink-0 flex-col justify-between">
              <div className="flex items-center gap-2">
                {/* Color 1 & Color 2 */}
                <button
                  type="button"
                  onClick={() => setActiveColorSlot(1)}
                  className={`flex flex-col items-center rounded border px-1.5 py-1 ${
                    activeColorSlot === 1
                      ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                      : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                  }`}
                >
                  <span
                    style={{ backgroundColor: color1 }}
                    className="h-6 w-6 rounded-[2px] border border-slate-500 shadow-inner"
                  />
                  <span className="mt-0.5 text-[9.5px] leading-tight">Color 1</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveColorSlot(2)}
                  className={`flex flex-col items-center rounded border px-1.5 py-1 ${
                    activeColorSlot === 2
                      ? 'border-[#0078d4] bg-[#cce8ff] dark:bg-[#0067c0]/35'
                      : 'border-transparent hover:bg-[#e5f3ff] dark:hover:bg-white/10'
                  }`}
                >
                  <span
                    style={{ backgroundColor: color2 }}
                    className="h-6 w-6 rounded-[2px] border border-slate-500 shadow-inner"
                  />
                  <span className="mt-0.5 text-[9.5px] leading-tight">Color 2</span>
                </button>

                {/* Iconic 2x10 Classic Microsoft Paint Color Grid */}
                <div className="space-y-1">
                  {[MS_PAINT_COLORS_ROW1, MS_PAINT_COLORS_ROW2].map((row, rIdx) => (
                    <div key={rIdx} className="flex items-center gap-1">
                      {row.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={hex}
                          onClick={() => selectPaletteColor(hex)}
                          style={{ backgroundColor: hex }}
                          className="h-[18px] w-[18px] rounded-[2px] border border-slate-400/80 dark:border-white/25 hover:scale-110 transition-transform"
                        />
                      ))}
                    </div>
                  ))}
                </div>

                {/* Edit Colors Rainbow Picker */}
                <button
                  type="button"
                  onClick={() => colorInputRef.current?.click()}
                  className="flex flex-col items-center rounded px-1.5 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
                >
                  <span className="h-6 w-6 rounded-full border border-slate-400 bg-[conic-gradient(#ef4444,#f59e0b,#22c55e,#06b6d4,#3b82f6,#a855f7,#ef4444)]" />
                  <span className="mt-0.5 text-[9.5px] leading-tight">Edit colors</span>
                </button>
                <input
                  ref={colorInputRef}
                  type="color"
                  value={activeColorSlot === 1 ? color1 : color2}
                  onChange={(e) => selectPaletteColor(e.target.value)}
                  className="sr-only"
                />
              </div>
              <div className="mt-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
                Colors
              </div>
            </div>
          </>
        ) : (
          /* VIEW RIBBON TAB */
          <div className="flex items-center gap-4 py-1 px-2">
            <div className="flex items-center gap-1.5 border-r border-slate-200 dark:border-white/10 pr-4">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 25))}
                className="flex flex-col items-center rounded px-2.5 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
              >
                <ZoomIn className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="mt-0.5">Zoom in</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 25))}
                className="flex flex-col items-center rounded px-2.5 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
              >
                <ZoomOut className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span className="mt-0.5">Zoom out</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="flex flex-col items-center rounded px-2.5 py-1 hover:bg-[#e5f3ff] dark:hover:bg-white/10"
              >
                <span className="text-sm font-bold text-[#0067c0] dark:text-[#4cc2ff]">100%</span>
                <span className="mt-0.5">Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-4 text-[12px]">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showRulers}
                  onChange={(e) => setShowRulers(e.target.checked)}
                  className="accent-[var(--win-accent)]"
                />
                <Ruler className="w-3.5 h-3.5 opacity-75" />
                <span>Rulers</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="accent-[var(--win-accent)]"
                />
                <Grid className="w-3.5 h-3.5 opacity-75" />
                <span>Gridlines</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showStatusBar}
                  onChange={(e) => setShowStatusBar(e.target.checked)}
                  className="accent-[var(--win-accent)]"
                />
                <span>Status bar</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* CANVAS WORKSPACE (Classic MS Paint Slate Backdrop + White Sharp Paper Sheet) */}
      <div className="win-scroll relative flex-1 overflow-auto bg-[#dce4f0] dark:bg-[#181b22] p-3">
        {showRulers && (
          <div className="mb-1.5 flex items-center gap-10 pl-2 text-[9px] text-slate-500 dark:text-slate-400 font-mono">
            {[0, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((mark) => (
              <span key={mark}>{mark}</span>
            ))}
          </div>
        )}

        <div
          style={{
            width: Math.round((canvasSize.w * zoom) / 100),
            height: Math.round((canvasSize.h * zoom) / 100),
          }}
          className="relative bg-white shadow-[0_2px_10px_rgba(0,0,0,0.18)] border border-slate-300 dark:border-white/20"
        >
          <canvas
            ref={canvasRef}
            width={960}
            height={520}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => setCursorPos(null)}
            className="h-full w-full cursor-crosshair touch-none block"
          />

          {/* Optional Gridlines Overlay */}
          {showGrid && (
            <div
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(0,0,0,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.09) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
              className="pointer-events-none absolute inset-0"
            />
          )}

          {/* Active Dashed Selection Marquee */}
          {selection && selection.w > 2 && selection.h > 2 && (
            <div
              style={{
                left: `${(selection.x / canvasSize.w) * 100}%`,
                top: `${(selection.y / canvasSize.h) * 100}%`,
                width: `${(selection.w / canvasSize.w) * 100}%`,
                height: `${(selection.h / canvasSize.h) * 100}%`,
              }}
              className="pointer-events-none absolute border border-dashed border-[#0078d4] bg-[#0078d4]/10"
            />
          )}

          {/* Inline Text Tool Input */}
          {textOverlay && (
            <input
              ref={textInputRef}
              type="text"
              value={textOverlay.value}
              onChange={(e) => setTextOverlay({ ...textOverlay, value: e.target.value })}
              onBlur={commitTextOverlay}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTextOverlay();
                if (e.key === 'Escape') setTextOverlay(null);
              }}
              style={{
                left: `${(textOverlay.x / canvasSize.w) * 100}%`,
                top: `${(textOverlay.y / canvasSize.h) * 100}%`,
                color: color1,
                fontSize: `${Math.max(14, lineWidth * 4)}px`,
              }}
              placeholder="Type text..."
              className="absolute min-w-[120px] border border-dashed border-[#0078d4] bg-white/85 px-1 outline-none"
            />
          )}
        </div>
      </div>

      {/* ROW 3: EXACT MICROSOFT PAINT STATUS BAR (+ X, Ypx | 960 x 520px | 100% - [slider] +) */}
      {showStatusBar && (
        <div className="flex items-center justify-between border-t border-slate-300 dark:border-white/10 bg-[#f0f0f0] dark:bg-[#242424] px-3 py-1 text-[11px] text-slate-700 dark:text-slate-300 tabular-nums">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 min-w-[96px]">
              <Crosshair className="w-3 h-3 opacity-70" />
              <span>{cursorPos ? `${cursorPos.x}, ${cursorPos.y}px` : ''}</span>
            </span>
            <span className="h-3.5 w-px bg-slate-300 dark:bg-white/15" />
            <span>
              {canvasSize.w} × {canvasSize.h}px
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-9 text-right">{zoom}%</span>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-400 text-[11px] leading-none hover:bg-black/8 dark:hover:bg-white/15"
            >
              −
            </button>
            <input
              type="range"
              min={50}
              max={200}
              step={25}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-24 accent-[#0078d4]"
            />
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(200, z + 25))}
              className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-400 text-[11px] leading-none hover:bg-black/8 dark:hover:bg-white/15"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
