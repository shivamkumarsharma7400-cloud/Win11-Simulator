import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCw, Image as ImageIcon, Check } from 'lucide-react';
import { useOS } from '../../context/OSContext';

interface PhotosProps {
  initialFileId?: string;
}

export const PhotosApp: React.FC<PhotosProps> = ({ initialFileId }) => {
  const { fsItems, updateSettings, pushNotification } = useOS();

  const images = useMemo(
    () => fsItems.filter((f) => f.type === 'image' && !f.inTrash && f.imageUrl),
    [fsItems]
  );

  const [activeId, setActiveId] = useState<string>(
    initialFileId || (images[0]?.id ?? '')
  );
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [applied, setApplied] = useState(false);

  const activePhoto = images.find((i) => i.id === activeId) || images[0];

  const handleSetWallpaper = () => {
    if (!activePhoto?.imageUrl) return;
    updateSettings({ customWallpaperUrl: activePhoto.imageUrl });
    setApplied(true);
    pushNotification('Personalization', `Desktop wallpaper updated to "${activePhoto.name}".`, 'settings');
    window.setTimeout(() => setApplied(false), 2000);
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 px-3 py-2 text-xs">
        <span className="truncate font-medium">
          {activePhoto ? activePhoto.name : 'No photos'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="w-10 text-center tabular-nums text-[11px] opacity-80">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            aria-label="Rotate"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          {activePhoto && (
            <button
              type="button"
              onClick={handleSetWallpaper}
              className="flex items-center gap-1.5 rounded-lg bg-win-accent px-3 py-1.5 text-xs font-medium text-white dark:text-slate-950"
            >
              {applied ? <Check className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>{applied ? 'Applied' : 'Set as Wallpaper'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex flex-1 items-center justify-center overflow-hidden p-4">
        {activePhoto?.imageUrl ? (
          <img
            src={activePhoto.imageUrl}
            alt={activePhoto.name}
            referrerPolicy="no-referrer"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
            }}
            className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-200"
          />
        ) : (
          <div className="text-xs text-slate-400">Save drawings from Paint or browse Pictures here.</div>
        )}
      </div>

      {/* Bottom Filmstrip */}
      <div className="flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-slate-900/90 p-2.5">
        {images.map((img) => (
          <button
            key={img.id}
            type="button"
            onClick={() => {
              setActiveId(img.id);
              setZoom(1);
              setRotation(0);
            }}
            className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
              activePhoto?.id === img.id
                ? 'border-sky-400 scale-105'
                : 'border-transparent opacity-65 hover:opacity-100'
            }`}
          >
            <img
              src={img.imageUrl}
              alt={img.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
};
