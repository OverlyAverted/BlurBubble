import { useRef, useState } from 'react';
import { Download, FileCheck2, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import { applyAntiAiCloakImageData } from '../../lib/antiAiCloak';
import { embedC2paManifestInPng } from '../../lib/c2paProvenance';
import { downloadBlob } from '../../lib/downloadBlob';
import {
  inspectMediaMetadata,
  stripMediaMetadata,
  type MediaMetadataReport,
} from '../../lib/mediaMetadataInspector';

export function MetadataAndCloakWorkbench() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cloakCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [fileName, setFileName] = useState<string>('');
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [report, setReport] = useState<MediaMetadataReport | null>(null);
  const [stripGpsAndExif, setStripGpsAndExif] = useState(true);
  const [stripXmpAndText, setStripXmpAndText] = useState(true);
  const [stripC2pa, setStripC2pa] = useState(false);
  const [resignSelfSigned, setResignSelfSigned] = useState(false);

  const [cloakStrength, setCloakStrength] = useState(0);
  const [cloakMetrics, setCloakMetrics] = useState<{ psnrDb: number; meanAbsDelta: number } | null>(null);
  const [isImageFile, setIsImageFile] = useState(false);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const renderCloakPreview = (img: HTMLImageElement, strength: number) => {
    const outCanvas = cloakCanvasRef.current;
    const diffCanvas = diffCanvasRef.current;
    if (!outCanvas || !diffCanvas) return;

    const maxEdge = 420;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    outCanvas.width = w;
    outCanvas.height = h;
    diffCanvas.width = w;
    diffCanvas.height = h;

    const outCtx = outCanvas.getContext('2d');
    const diffCtx = diffCanvas.getContext('2d');
    if (!outCtx || !diffCtx) return;

    outCtx.drawImage(img, 0, 0, w, h);
    const srcData = outCtx.getImageData(0, 0, w, h);
    const result = applyAntiAiCloakImageData(srcData, strength);
    outCtx.putImageData(result.cloaked, 0, 0);
    diffCtx.putImageData(result.diffPreview, 0, 0);
    setCloakMetrics({ psnrDb: result.psnrDb, meanAbsDelta: result.meanAbsDelta });
  };

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    setStatusMsg(null);
    setCloakStrength(0);
    setCloakMetrics(null);
    setFileName(file.name);

    const buf = new Uint8Array(await file.arrayBuffer());
    setRawBytes(buf);
    const parsed = inspectMediaMetadata(buf);
    setReport(parsed);

    const imageLike = parsed.format === 'jpeg' || parsed.format === 'png' || parsed.format === 'webp';
    setIsImageFile(imageLike);
    if (imageLike) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setLoadedImg(img);
        window.setTimeout(() => renderCloakPreview(img, 0), 0);
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        setLoadedImg(null);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } else {
      setLoadedImg(null);
    }
  };

  const handleCloakChange = (next: number) => {
    setCloakStrength(next);
    if (loadedImg) {
      renderCloakPreview(loadedImg, next);
    }
  };

  const handleExportClean = async () => {
    if (!rawBytes || !report) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      // If anti-AI cloak is enabled on an image, export a fresh metadata-free PNG canvas.
      if (isImageFile && loadedImg && cloakStrength > 0) {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = loadedImg.naturalWidth;
        exportCanvas.height = loadedImg.naturalHeight;
        const ctx = exportCanvas.getContext('2d');
        if (!ctx) throw new Error('Could not initialize image export canvas.');
        ctx.drawImage(loadedImg, 0, 0);
        const srcData = ctx.getImageData(0, 0, exportCanvas.width, exportCanvas.height);
        const cloaked = applyAntiAiCloakImageData(srcData, cloakStrength);
        ctx.putImageData(cloaked.cloaked, 0, 0);

        let blob = await new Promise<Blob>((resolve, reject) => {
          exportCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('PNG export failed.'))),
            'image/png',
          );
        });

        if (resignSelfSigned) {
          const pngBytes = new Uint8Array(await blob.arrayBuffer());
          const { signedBytes } = await embedC2paManifestInPng(pngBytes, {
            action: 'c2pa.redacted',
            softwareAgent: 'BlurBubble On-Device Shield',
            maskMode: `anti_ai_cloak_${cloakStrength}pct`,
            zoneCount: 0,
            exifStripped: true,
            rfc9402PolicyHex: null,
          });
          const signedBuf = new ArrayBuffer(signedBytes.byteLength);
          new Uint8Array(signedBuf).set(signedBytes);
          blob = new Blob([signedBuf], { type: 'image/png' });
        }

        const cleanName = `${fileName.replace(/\.[^.]+$/, '')}-shielded.png`;
        downloadBlob(blob, cleanName);
        setStatusMsg(
          `Saved ${cleanName} with all container metadata removed${resignSelfSigned ? ' and self-signed BlurBubble provenance attached' : ''}.`,
        );
        return;
      }

      if (report.format === 'mp4') {
        setStatusMsg(
          'MP4 lossless header scrubbing is read-only here to prevent corrupting video indexes. Re-export the video inside Live Camera Redactor to strip container tags safely.',
        );
        return;
      }

      const scrubbed = stripMediaMetadata(rawBytes, {
        stripGpsAndExif,
        stripXmpAndText,
        stripC2pa,
      });

      const outBuffer = new ArrayBuffer(scrubbed.bytes.byteLength);
      new Uint8Array(outBuffer).set(scrubbed.bytes);
      let blob = new Blob([outBuffer], { type: report.mimeType });
      let signedNote = '';

      if (resignSelfSigned && scrubbed.format === 'png') {
        const { signedBytes } = await embedC2paManifestInPng(scrubbed.bytes, {
          action: 'c2pa.redacted',
          softwareAgent: 'BlurBubble On-Device Shield',
          maskMode: 'metadata_scrub',
          zoneCount: 0,
          exifStripped: stripGpsAndExif,
          rfc9402PolicyHex: null,
        });
        const signedBuf = new ArrayBuffer(signedBytes.byteLength);
        new Uint8Array(signedBuf).set(signedBytes);
        blob = new Blob([signedBuf], { type: 'image/png' });
        signedNote = ' + self-signed PNG provenance added';
      }

      const cleanName = `${fileName.replace(/\.[^.]+$/, '')}-clean.${report.format === 'unknown' ? 'bin' : report.format}`;
      downloadBlob(blob, cleanName);
      setStatusMsg(`Removed ${scrubbed.removedCount} metadata block(s)${signedNote}. Saved ${cleanName}.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="metadata-c2pa-cloak-workbench"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">On-Device Tool</span>
            <span aria-hidden="true">·</span>
            <span>JPEG · PNG · WebP · MP4</span>
            <span aria-hidden="true">·</span>
            <span>Zero upload</span>
          </div>
          <h3 className="text-base font-semibold text-white">Metadata, C2PA Inspector &amp; Anti-AI Cloak</h3>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Inspect hidden GPS, camera tags, XMP history, and Content Credentials (C2PA) before you post—then strip selectively or test experimental pixel cloaking.
          </p>
        </div>
        <div className="shrink-0">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4"
            className="hidden"
            onChange={(e) => void handleFileSelected(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Inspect File</span>
          </button>
        </div>
      </div>

      {!report ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-800 text-center space-y-2">
          <p className="text-sm text-slate-300">Drop or select a photo or MP4 to inspect hidden metadata locally.</p>
          <p className="text-xs text-slate-500">
            Files stay strictly inside your browser memory. Nothing is sent to any server.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 bg-slate-900/50 border border-slate-800/80 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
              <span className="text-white font-semibold">{fileName}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="uppercase">{report.format}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{(report.byteLength / 1024).toFixed(1)} KB</span>
            </div>
            <div className="flex items-center gap-2">
              {report.gpsFound ? (
                <span className="text-rose-400 font-semibold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  GPS tag found
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  No GPS tag
                </span>
              )}
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={report.c2paPresent ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                {report.c2paPresent ? 'C2PA present' : 'No C2PA manifest'}
              </span>
            </div>
          </div>

          {report.findings.length > 0 ? (
            <ul className="divide-y divide-slate-900 text-xs bg-slate-900/30 border border-slate-800/80 rounded-xl px-3">
              {report.findings.map((item) => (
                <li key={item.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <div className="font-semibold text-slate-100">
                      {item.label}
                      <span className="ml-2 font-mono text-[11px] font-normal text-slate-400">
                        {item.rawTag}
                      </span>
                    </div>
                    <p className="text-slate-400">{item.detail}</p>
                  </div>
                  <span
                    className={
                      item.severity === 'high'
                        ? 'text-rose-400 font-semibold shrink-0'
                        : item.severity === 'medium'
                          ? 'text-amber-300 font-medium shrink-0'
                          : 'text-slate-400 shrink-0'
                    }
                  >
                    {item.severity === 'high' ? 'High risk' : item.severity === 'medium' ? 'Review' : 'Info'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-400">{report.removableSummary}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            <label className="min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={stripGpsAndExif}
                onChange={(e) => setStripGpsAndExif(e.target.checked)}
                className="accent-emerald-400"
              />
              <span className="text-slate-200">Strip GPS &amp; EXIF</span>
            </label>
            <label className="min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={stripXmpAndText}
                onChange={(e) => setStripXmpAndText(e.target.checked)}
                className="accent-emerald-400"
              />
              <span className="text-slate-200">Strip XMP / IPTC / text</span>
            </label>
            <label className="min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={stripC2pa}
                onChange={(e) => setStripC2pa(e.target.checked)}
                className="accent-amber-400"
              />
              <span className="text-slate-200">Strip C2PA manifest</span>
            </label>
            <label className="min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={resignSelfSigned}
                onChange={(e) => setResignSelfSigned(e.target.checked)}
                className="accent-emerald-400"
              />
              <span className="text-slate-200">Re-sign (PNG self-key)</span>
            </label>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            C2PA trade-off: Content Credentials help prove media authenticity, yet can also expose device or creator hints. Keeping C2PA preserves transparency; stripping protects anonymity but removes provenance.
          </p>

          {isImageFile && loadedImg && (
            <div className="border-t border-slate-900 pt-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Experimental Anti-AI Pixel Cloak</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adds subtle high-frequency pixel noise. Honest limit: social-media JPEG recompression, resizing, or screenshots can weaken or remove it.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-300 shrink-0">
                  {cloakStrength}% {cloakMetrics ? `· ${cloakMetrics.psnrDb} dB PSNR` : ''}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={cloakStrength}
                onChange={(e) => handleCloakChange(Number(e.target.value))}
                className="w-full accent-amber-400"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">Preview</div>
                  <canvas ref={cloakCanvasRef} className="w-full rounded-xl border border-slate-800 bg-slate-950" />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">12× Amplified Noise Map</div>
                  <canvas ref={diffCanvasRef} className="w-full rounded-xl border border-slate-800 bg-slate-950" />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900">
            <span className="text-xs text-slate-400">{statusMsg || 'Ready to export clean copy.'}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleExportClean()}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{busy ? 'Processing...' : cloakStrength > 0 ? 'Export Cloaked PNG' : 'Export Clean File'}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
