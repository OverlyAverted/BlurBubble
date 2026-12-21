import { CheckCircle2, ImagePlus, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import React from 'react';
import { createSampleSceneDataUrl } from '../../lib/redactorSampleScene';
import { BatchPhotoQueueStrip, type BatchPhotoItem } from './BatchPhotoQueueStrip';

interface RedactorPhotoStageProps {
  photoUrl: string | null;
  photoFilename: string;
  photoDims: { w: number; h: number } | null;
  isDraggingFile: boolean;
  setIsDraggingFile: (dragging: boolean) => void;
  detectingFaces: boolean;
  detectNote: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onMultipleFilesPicked: (files: File[]) => void;
  onLoadSamplePhoto: (url: string, filename: string) => void;
  onClearPhoto: () => void;
  onCanvasPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onCanvasPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onCanvasPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  batchItems: BatchPhotoItem[];
  activeBatchItemId: string | null;
  isExportingZip: boolean;
  zipProgress: { done: number; total: number } | null;
  onSelectBatchItem: (id: string) => void;
  onAddBatchFiles: (files: File[]) => void;
  onRemoveBatchItem: (id: string) => void;
  onClearBatchAll: () => void;
  onExportBatchZip: () => void;
  onApplyBatchRuleToAll: (rule: 'blur_all' | 'keep_none') => void;
}

export const RedactorPhotoStage: React.FC<RedactorPhotoStageProps> = ({
  photoUrl,
  photoFilename,
  photoDims,
  isDraggingFile,
  setIsDraggingFile,
  detectingFaces,
  detectNote,
  fileInputRef,
  previewCanvasRef,
  onMultipleFilesPicked,
  onLoadSamplePhoto,
  onClearPhoto,
  onCanvasPointerDown,
  onCanvasPointerMove,
  onCanvasPointerUp,
  batchItems,
  activeBatchItemId,
  isExportingZip,
  zipProgress,
  onSelectBatchItem,
  onAddBatchFiles,
  onRemoveBatchItem,
  onClearBatchAll,
  onExportBatchZip,
  onApplyBatchRuleToAll,
}) => {
  if (!photoUrl) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          onMultipleFilesPicked(Array.from(e.dataTransfer.files ?? []));
        }}
        className={`min-h-[340px] sm:min-h-[420px] flex flex-col items-center justify-center p-6 sm:p-10 text-center transition border-2 border-dashed m-3 rounded-2xl ${
          isDraggingFile ? 'border-emerald-400 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/40'
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4">
          <Upload className="w-7 h-7" />
        </div>
        <h3 className="text-base sm:text-lg font-bold text-white mb-1.5">
          Drop a photo here or pick from your device
        </h3>
        <p className="text-xs text-slate-400 max-w-md mb-6 leading-relaxed">
          Photos stay in your browser memory only—never uploaded. BlurBubble automatically locates faces and strips EXIF/GPS metadata on export.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            id="btn-choose-photo-file"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-lg shadow-emerald-500/20"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Choose Photo</span>
          </button>
          <button
            id="btn-load-sample-photo"
            type="button"
            onClick={() => {
              const sampleUrl = createSampleSceneDataUrl();
              if (sampleUrl) onLoadSamplePhoto(sampleUrl, 'sample-street-portrait.png');
            }}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-2 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Try Instant Demo Photo</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-mono text-slate-300 truncate max-w-[220px] sm:max-w-sm">
            {photoFilename}
          </span>
          {photoDims && (
            <span className="text-[10px] font-mono text-slate-500 shrink-0">
              {photoDims.w}&times;{photoDims.h}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            Change Photo
          </button>
          <button
            type="button"
            onClick={onClearPhoto}
            className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/50 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs cursor-pointer"
            aria-label="Clear photo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative bg-black rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center">
        <canvas
          ref={previewCanvasRef}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          className="max-w-full max-h-[62vh] w-auto h-auto touch-none cursor-crosshair block"
        />
        {detectingFaces && (
          <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center gap-2 text-xs font-mono text-emerald-300">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Scanning for faces...</span>
          </div>
        )}
      </div>

      {detectNote && <p className="text-[11px] font-mono text-slate-400 px-1">{detectNote}</p>}

      <BatchPhotoQueueStrip
        items={batchItems}
        activeItemId={activeBatchItemId}
        isExportingZip={isExportingZip}
        zipProgress={zipProgress}
        onSelectItem={onSelectBatchItem}
        onAddFiles={onAddBatchFiles}
        onRemoveItem={onRemoveBatchItem}
        onClearAll={onClearBatchAll}
        onExportZip={onExportBatchZip}
        onApplyRuleToAll={onApplyBatchRuleToAll}
      />
    </div>
  );
};
