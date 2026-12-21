import { useCallback, useEffect, useRef, useState } from 'react';
import { buildZipBlob, type ZipFileEntry } from '../../lib/zipExporter';
import { embedC2paManifestInPng } from '../../lib/c2paProvenance';
import { downloadBlob } from '../../lib/downloadBlob';
import { renderMultiZoneRedactedImage, type RedactionZone } from '../../lib/redactedMediaExport';
import type { PrivacyLevel } from '../../types';
import type { BatchPhotoItem } from './BatchPhotoQueueStrip';

const MAX_BATCH_FILES = 50;

export function filterActiveZones(zones: RedactionZone[], keptZoneIds: string[]): RedactionZone[] {
  if (keptZoneIds.length === 0) return zones;
  const kept = new Set(keptZoneIds);
  return zones.filter((z) => !kept.has(z.id));
}

export function useBatchPhotoQueue(opts: {
  detectZonesForUrl: (url: string, w: number, h: number) => Promise<RedactionZone[]>;
  maskMode: PrivacyLevel;
  blurStrength: number;
  includeStamp: boolean;
  c2paEnabled: boolean;
  onStatus: (msg: string) => void;
}) {
  const [items, setItems] = useState<BatchPhotoItem[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number } | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrl = useCallback((url: string, isObjectUrl: boolean) => {
    if (!isObjectUrl) return;
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  }, []);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
    };
  }, []);

  const addFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      const remaining = Math.max(0, MAX_BATCH_FILES - items.length);
      const accepted = imageFiles.slice(0, remaining);
      if (accepted.length === 0) {
        opts.onStatus(`Batch queue full (max ${MAX_BATCH_FILES} photos).`);
        return;
      }

      const newEntries: BatchPhotoItem[] = accepted.map((file, idx) => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        return {
          id: `batch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name || `photo-${idx + 1}.png`,
          sourceBlobUrl: url,
          isObjectUrl: true,
          width: 0,
          height: 0,
          status: 'pending',
          zones: [],
          keptZoneIds: [],
        };
      });

      setItems((prev) => [...prev, ...newEntries]);
      if (!activeItemId && newEntries[0]) {
        setActiveItemId(newEntries[0].id);
      }

      // Sequentially load & scan each image so browser memory stays bounded
      for (const entry of newEntries) {
        setItems((prev) =>
          prev.map((it) => (it.id === entry.id ? { ...it, status: 'scanning' } : it))
        );
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Could not decode image'));
            img.src = entry.sourceBlobUrl;
          });
          const detectedZones = await opts.detectZonesForUrl(
            entry.sourceBlobUrl,
            img.naturalWidth,
            img.naturalHeight
          );
          setItems((prev) =>
            prev.map((it) =>
              it.id === entry.id
                ? {
                    ...it,
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                    zones: detectedZones,
                    status: 'ready',
                  }
                : it
            )
          );
        } catch (err) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === entry.id
                ? {
                    ...it,
                    status: 'error',
                    errorMsg: err instanceof Error ? err.message : 'Scan failed',
                  }
                : it
            )
          );
        }
      }
    },
    [activeItemId, items.length, opts]
  );

  const syncActiveZones = useCallback(
    (itemId: string, nextZones: RedactionZone[], nextKeptIds: string[]) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId ? { ...it, zones: nextZones, keptZoneIds: nextKeptIds } : it
        )
      );
    },
    []
  );

  const removeItem = useCallback(
    (id: string) => {
      setItems((prev) => {
        const target = prev.find((it) => it.id === id);
        if (target) revokeUrl(target.sourceBlobUrl, target.isObjectUrl);
        const next = prev.filter((it) => it.id !== id);
        if (activeItemId === id) {
          setActiveItemId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeItemId, revokeUrl]
  );

  const clearAll = useCallback(() => {
    setItems((prev) => {
      prev.forEach((it) => revokeUrl(it.sourceBlobUrl, it.isObjectUrl));
      return [];
    });
    setActiveItemId(null);
    setZipProgress(null);
  }, [revokeUrl]);

  const applyRuleToAll = useCallback((rule: 'blur_all' | 'keep_none') => {
    if (rule === 'blur_all' || rule === 'keep_none') {
      setItems((prev) => prev.map((it) => ({ ...it, keptZoneIds: [] })));
      opts.onStatus('Reset all batch photos to redact every detected zone.');
    }
  }, [opts]);

  const exportZip = useCallback(async () => {
    const readyItems = items.filter((it) => it.status === 'ready' || it.status === 'exported');
    if (readyItems.length === 0) return;
    setIsExportingZip(true);
    setZipProgress({ done: 0, total: readyItems.length });

    try {
      const zipEntries: ZipFileEntry[] = [];
      const workCanvas = document.createElement('canvas');
      const scratchCanvas = document.createElement('canvas');

      for (let i = 0; i < readyItems.length; i++) {
        const item = readyItems[i];
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error(`Failed to reload ${item.fileName}`));
          img.src = item.sourceBlobUrl;
        });

        const activeZones = filterActiveZones(item.zones, item.keptZoneIds);
        workCanvas.width = img.naturalWidth || img.width || 960;
        workCanvas.height = img.naturalHeight || img.height || 640;
        renderMultiZoneRedactedImage(workCanvas, scratchCanvas, {
          image: img,
          zones: activeZones,
          defaultMode: opts.maskMode,
          blurStrength: opts.blurStrength,
          showZoneOutlines: false,
          includeStamp: opts.includeStamp,
        });

        const blob = await new Promise<Blob | null>((resolve) =>
          workCanvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          let finalBytes = new Uint8Array(await blob.arrayBuffer());
          if (opts.c2paEnabled) {
            try {
              const signed = await embedC2paManifestInPng(finalBytes, {
                action: 'c2pa.redacted',
                maskMode: opts.maskMode,
                zoneCount: activeZones.length,
                exifStripped: true,
              });
              finalBytes = new Uint8Array(signed.signedBytes);
            } catch {
              // Keep clean EXIF-stripped PNG if signing fails
            }
          }
          const base = item.fileName.replace(/\.[^.]+$/, '');
          zipEntries.push({
            name: `${base}-blurbubble-clean.png`,
            data: finalBytes,
          });
        }

        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'exported' } : it))
        );
        setZipProgress({ done: i + 1, total: readyItems.length });
      }

      if (zipEntries.length > 0) {
        const zipBlob = buildZipBlob(zipEntries);
        downloadBlob(zipBlob, `blurbubble-batch-${zipEntries.length}-clean.zip`);
        opts.onStatus(`Exported ${zipEntries.length} EXIF-free photo(s) into a single ZIP.`);
      }
    } finally {
      setIsExportingZip(false);
    }
  }, [items, opts]);

  return {
    items,
    activeItemId,
    setActiveItemId,
    isExportingZip,
    zipProgress,
    addFiles,
    syncActiveZones,
    removeItem,
    clearAll,
    applyRuleToAll,
    exportZip,
  };
}
