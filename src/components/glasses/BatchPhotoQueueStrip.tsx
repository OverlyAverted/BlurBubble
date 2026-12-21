import { CheckCircle2, Eye, EyeOff, FolderArchive, ImagePlus, Trash2 } from 'lucide-react';
import React, { useRef } from 'react';
import type { RedactionZone } from '../../lib/redactedMediaExport';

export type BatchZoneDecision = 'redact' | 'keep';

export interface BatchPhotoItem {
  id: string;
  fileName: string;
  sourceBlobUrl: string;
  isObjectUrl: boolean;
  width: number;
  height: number;
  status: 'pending' | 'scanning' | 'ready' | 'exported' | 'error';
  zones: RedactionZone[];
  keptZoneIds: string[];
  errorMsg?: string;
}

interface BatchPhotoQueueStripProps {
  items: BatchPhotoItem[];
  activeItemId: string | null;
  isExportingZip: boolean;
  zipProgress: { done: number; total: number } | null;
  onSelectItem: (id: string) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onExportZip: () => void;
  onApplyRuleToAll: (rule: 'blur_all' | 'keep_none') => void;
}

export const BatchPhotoQueueStrip: React.FC<BatchPhotoQueueStripProps> = ({
  items,
  activeItemId,
  isExportingZip,
  zipProgress,
  onSelectItem,
  onAddFiles,
  onRemoveItem,
  onClearAll,
  onExportZip,
  onApplyRuleToAll,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  if (items.length === 0) return null;

  const readyCount = items.filter((i) => i.status === 'ready' || i.status === 'exported').length;
  const totalFaces = items.reduce((sum, i) => sum + i.zones.length, 0);
  const totalKept = items.reduce((sum, i) => sum + i.keptZoneIds.length, 0);

  return (
    <section
      id="batch-photo-queue-strip"
      aria-label="Batch Photo Queue"
      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono tabular-nums">
          <span className="font-semibold text-white">Batch Queue</span>
          <span className="text-slate-500">·</span>
          <span>{items.length}/50 photos</span>
          <span className="text-slate-500">·</span>
          <span>{totalFaces} zones</span>
          {totalKept > 0 && (
            <>
              <span className="text-slate-500">·</span>
              <span className="text-cyan-300">{totalKept} kept visible</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const selected = Array.from(e.target.files ?? []).filter((f) =>
                f.type.startsWith('image/')
              );
              if (selected.length > 0) onAddFiles(selected);
              e.target.value = '';
            }}
          />
          <button
            id="btn-batch-add-photos"
            type="button"
            onClick={() => inputRef.current?.click()}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-medium text-slate-200 hover:border-slate-500 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Add More
          </button>
          <button
            id="btn-batch-blur-all"
            type="button"
            onClick={() => onApplyRuleToAll('blur_all')}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-800 bg-slate-900/70 text-xs text-slate-300 hover:text-white hover:border-slate-600 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Redact every detected face across all queued photos"
          >
            <EyeOff className="w-3.5 h-3.5" />
            Blur All
          </button>
          <button
            id="btn-batch-clear"
            type="button"
            onClick={onClearAll}
            disabled={isExportingZip}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-800 bg-slate-900/70 text-xs text-slate-400 hover:text-rose-300 hover:border-rose-500/40 flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
          <button
            id="btn-batch-export-zip"
            type="button"
            onClick={onExportZip}
            disabled={isExportingZip || readyCount === 0}
            className="min-h-[36px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            {isExportingZip && zipProgress
              ? `Zipping ${zipProgress.done}/${zipProgress.total}`
              : `Export ZIP (${readyCount})`}
          </button>
        </div>
      </div>

      {isExportingZip && zipProgress && (
        <div className="space-y-1">
          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-150"
              style={{
                width: `${Math.round((zipProgress.done / Math.max(1, zipProgress.total)) * 100)}%`,
              }}
            />
          </div>
          <p className="text-[11px] font-mono text-slate-400 tabular-nums">
            Stripping EXIF and bundling clean PNGs locally ({zipProgress.done}/{zipProgress.total})
          </p>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => {
          const isActive = item.id === activeItemId;
          const keptCount = item.keptZoneIds.length;
          return (
            <div
              key={item.id}
              className={`relative shrink-0 w-24 rounded-lg border overflow-hidden transition ${
                isActive
                  ? 'border-emerald-400 bg-emerald-950/20'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectItem(item.id)}
                className="block w-full text-left cursor-pointer"
                aria-label={`Select ${item.fileName}`}
              >
                <div className="relative h-16 w-full bg-slate-900">
                  <img
                    src={item.sourceBlobUrl}
                    alt={item.fileName}
                    className="h-full w-full object-cover"
                  />
                  {item.status === 'exported' && (
                    <span className="absolute top-1 left-1 rounded bg-emerald-950/90 p-0.5 text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                    </span>
                  )}
                  {item.status === 'scanning' && (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-[10px] font-mono text-emerald-300">
                      Scanning…
                    </span>
                  )}
                </div>
                <div className="px-1.5 py-1">
                  <div className="truncate text-[10px] font-medium text-slate-200">
                    {item.fileName}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 tabular-nums">
                    <span>{item.zones.length}z</span>
                    {keptCount > 0 && (
                      <span className="flex items-center gap-0.5 text-cyan-300">
                        <Eye className="w-2.5 h-2.5" />
                        {keptCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.fileName}`}
                onClick={() => onRemoveItem(item.id)}
                className="absolute top-1 right-1 h-6 w-6 rounded bg-slate-950/85 text-slate-300 hover:text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
