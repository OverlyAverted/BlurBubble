import type { PrivacyLevel } from '../types';

export interface RedactedFrameOptions {
  width: number;
  height: number;
  isMirrored: boolean;
  shouldRedact: boolean;
  privacyLevel: PrivacyLevel;
  emergencyActive?: boolean;
  trackingMode: 'face' | 'body';
  blurXPercent: number;
  blurYPercent: number;
  trackedZones?: Array<{ x: number; y: number; wPct?: number; hPct?: number }>;
  anonymousId: string;
}

const EMOJI_MASKS = ['🤫', '🕶️', '🔒', '🛡️', '👽', '👁️'];

function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  videoEl: HTMLVideoElement,
  targetW: number,
  targetH: number,
  mirrored: boolean
) {
  const vw = videoEl.videoWidth || targetW;
  const vh = videoEl.videoHeight || targetH;
  const videoRatio = vw / vh;
  const targetRatio = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  if (videoRatio > targetRatio) {
    sw = vh * targetRatio;
    sx = (vw - sw) / 2;
  } else {
    sh = vw / targetRatio;
    sy = (vh - sh) / 2;
  }

  ctx.save();
  if (mirrored) {
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, targetW, targetH);
  ctx.restore();
}

function drawVirtualSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  trackingMode: 'face' | 'body'
) {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, width, height);

  // Tactical background dot matrix
  ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
  for (let gx = 24; gx < width; gx += 28) {
    for (let gy = 24; gy < height; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stylized subject silhouette in virtual mode
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (trackingMode === 'body') {
    ctx.ellipse(cx, cy - 55, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 46, cy - 16, 92, 130, 22);
  } else {
    ctx.ellipse(cx, cy, 48, 60, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawRedactedCompositeFrame(
  ctx: CanvasRenderingContext2D,
  videoEl: HTMLVideoElement | null,
  pixelBufferCanvas: HTMLCanvasElement,
  opts: RedactedFrameOptions
) {
  const {
    width,
    height,
    isMirrored,
    shouldRedact,
    privacyLevel,
    emergencyActive,
    trackingMode,
    blurXPercent,
    blurYPercent,
    anonymousId,
  } = opts;

  const cx = Math.max(40, Math.min(width - 40, (blurXPercent / 100) * width));
  const cy = Math.max(40, Math.min(height - 40, (blurYPercent / 100) * height));

  const hasLiveVideo =
    videoEl !== null &&
    videoEl.readyState >= 2 &&
    videoEl.videoWidth > 0 &&
    videoEl.videoHeight > 0;

  if (hasLiveVideo && videoEl) {
    drawVideoCover(ctx, videoEl, width, height, isMirrored);
  } else {
    drawVirtualSceneFrame(ctx, width, height, cx, cy, trackingMode);
  }

  if (!shouldRedact || (privacyLevel === 'none' && !emergencyActive)) {
    return;
  }

  const effectiveMode: PrivacyLevel = emergencyActive ? 'strict_blur' : privacyLevel;
  const zonesToRender =
    opts.trackedZones && opts.trackedZones.length > 0
      ? opts.trackedZones
      : [{ x: blurXPercent, y: blurYPercent }];

  for (const zone of zonesToRender) {
    const zcx = Math.max(40, Math.min(width - 40, (zone.x / 100) * width));
    const zcy = Math.max(40, Math.min(height - 40, (zone.y / 100) * height));
    const rx = zone.wPct
      ? Math.max(24, Math.round(((zone.wPct / 100) * width) / 2))
      : trackingMode === 'body'
        ? Math.round(width * 0.14)
        : Math.round(width * 0.13);
    const ry = zone.hPct
      ? Math.max(24, Math.round(((zone.hPct / 100) * height) / 2))
      : trackingMode === 'body'
        ? Math.round(height * 0.30)
        : Math.round(height * 0.19);
    drawSingleZone(ctx, pixelBufferCanvas, width, height, zcx, zcy, rx, ry, effectiveMode, emergencyActive, trackingMode, anonymousId);
  }

  // Non-identifying privacy compliance tag (no EXIF, no user PII)
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(12, height - 30, 212, 20);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BLURBUBBLE // EXIF-STRIPPED', 20, height - 20);
  ctx.restore();
}

function drawSingleZone(
  ctx: CanvasRenderingContext2D,
  pixelBufferCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  effectiveMode: PrivacyLevel,
  emergencyActive: boolean | undefined,
  trackingMode: 'face' | 'body',
  anonymousId: string
) {

  if (effectiveMode === 'black_bar') {
    ctx.save();
    ctx.fillStyle = '#000000';
    const barW = rx * 2.2;
    const barH = Math.max(36, Math.round(ry * 0.72));
    ctx.fillRect(cx - barW / 2, cy - barH / 2, barW, barH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - barW / 2, cy - barH / 2, barW, barH);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('[ REDACTED ]', cx, cy);
    ctx.restore();
  } else if (effectiveMode === 'pixelate') {
    const boxX = Math.max(0, Math.floor(cx - rx));
    const boxY = Math.max(0, Math.floor(cy - ry));
    const boxW = Math.min(width - boxX, rx * 2);
    const boxH = Math.min(height - boxY, ry * 2);

    if (boxW > 8 && boxH > 8) {
      const blocksX = 12;
      const blocksY = trackingMode === 'body' ? 18 : 12;
      if (pixelBufferCanvas.width !== blocksX || pixelBufferCanvas.height !== blocksY) {
        pixelBufferCanvas.width = blocksX;
        pixelBufferCanvas.height = blocksY;
      }
      const pCtx = pixelBufferCanvas.getContext('2d');
      if (pCtx) {
        pCtx.imageSmoothingEnabled = true;
        pCtx.drawImage(ctx.canvas, boxX, boxY, boxW, boxH, 0, 0, blocksX, blocksY);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pixelBufferCanvas, 0, 0, blocksX, blocksY, boxX, boxY, boxW, boxH);
        ctx.imageSmoothingEnabled = true;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (effectiveMode === 'emoji') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const maskEmoji = EMOJI_MASKS[(anonymousId?.charCodeAt(0) || 0) % EMOJI_MASKS.length];
    ctx.font = `${Math.round(Math.min(rx, ry) * 1.15)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(maskEmoji, cx, cy + 2);
    ctx.restore();
  } else if (effectiveMode === 'magic_removal' || effectiveMode === 'custom_avatar') {
    // Heavily blurred ambient halo blended over subject silhouette
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.filter = 'blur(36px) saturate(0.7)';
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.fillRect(cx - rx * 1.1, cy - ry * 1.1, rx * 2.2, ry * 2.2);
    ctx.restore();
  } else {
    // strict_blur (default) — genuine heavy Gaussian blur pass directly baked into exported buffer
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.filter = 'blur(26px) brightness(1.03)';
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.filter = 'none';
    ctx.fillStyle = emergencyActive ? 'rgba(127, 29, 29, 0.35)' : 'rgba(16, 185, 129, 0.14)';
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.strokeStyle = emergencyActive ? 'rgba(239, 68, 68, 0.85)' : 'rgba(52, 211, 153, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export interface RedactionZone {
  id: string;
  xPercent: number;
  yPercent: number;
  rxPercent: number;
  ryPercent: number;
  mode?: PrivacyLevel;
  label?: string;
}

export interface MultiZoneImageRenderOptions {
  image: HTMLImageElement;
  zones: RedactionZone[];
  defaultMode: PrivacyLevel;
  blurStrength?: number; // 8..44
  showZoneOutlines?: boolean;
  selectedZoneId?: string | null;
  includeStamp?: boolean;
}

function applyMaskToCanvasRegion(
  ctx: CanvasRenderingContext2D,
  pixelBufferCanvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  mode: PrivacyLevel,
  blurStrength: number
) {
  if (mode === 'none') return;
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;

  if (mode === 'black_bar') {
    ctx.save();
    ctx.fillStyle = '#000000';
    const barW = rx * 2.1;
    const barH = Math.max(24, ry * 0.8);
    ctx.fillRect(cx - barW / 2, cy - barH / 2, barW, barH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.5, Math.round(width / 480));
    ctx.strokeRect(cx - barW / 2, cy - barH / 2, barW, barH);
    ctx.restore();
    return;
  }

  if (mode === 'pixelate') {
    const boxX = Math.max(0, Math.floor(cx - rx));
    const boxY = Math.max(0, Math.floor(cy - ry));
    const boxW = Math.min(width - boxX, Math.ceil(rx * 2));
    const boxH = Math.min(height - boxY, Math.ceil(ry * 2));
    if (boxW > 6 && boxH > 6) {
      const blocks = Math.max(6, Math.min(18, Math.round(22 - blurStrength * 0.35)));
      if (pixelBufferCanvas.width !== blocks || pixelBufferCanvas.height !== blocks) {
        pixelBufferCanvas.width = blocks;
        pixelBufferCanvas.height = blocks;
      }
      const pCtx = pixelBufferCanvas.getContext('2d');
      if (pCtx) {
        pCtx.imageSmoothingEnabled = true;
        pCtx.drawImage(ctx.canvas, boxX, boxY, boxW, boxH, 0, 0, blocks, blocks);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(pixelBufferCanvas, 0, 0, blocks, blocks, boxX, boxY, boxW, boxH);
        ctx.imageSmoothingEnabled = true;
        ctx.restore();
      }
    }
    return;
  }

  if (mode === 'emoji') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();
    ctx.font = `${Math.max(18, Math.round(Math.min(rx, ry) * 1.35))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛡️', cx, cy + 2);
    ctx.restore();
    return;
  }

  // strict_blur / magic_removal / default Gaussian pixel bake
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.filter = `blur(${Math.max(8, blurStrength)}px) brightness(1.02)`;
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.filter = 'none';
  ctx.restore();
}

export function renderMultiZoneRedactedImage(
  canvas: HTMLCanvasElement,
  pixelBufferCanvas: HTMLCanvasElement,
  opts: MultiZoneImageRenderOptions
) {
  const {
    image,
    zones,
    defaultMode,
    blurStrength = 26,
    showZoneOutlines = false,
    selectedZoneId = null,
    includeStamp = false,
  } = opts;

  const naturalW = image.naturalWidth || image.width || 800;
  const naturalH = image.naturalHeight || image.height || 600;
  const maxDim = 1920;
  const scale = naturalW > maxDim || naturalH > maxDim
    ? Math.min(maxDim / naturalW, maxDim / naturalH)
    : 1;
  const targetW = Math.max(1, Math.round(naturalW * scale));
  const targetH = Math.max(1, Math.round(naturalH * scale));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(image, 0, 0, targetW, targetH);

  for (const zone of zones) {
    const cx = (zone.xPercent / 100) * targetW;
    const cy = (zone.yPercent / 100) * targetH;
    const rx = Math.max(14, (zone.rxPercent / 100) * targetW);
    const ry = Math.max(14, (zone.ryPercent / 100) * targetH);
    applyMaskToCanvasRegion(ctx, pixelBufferCanvas, cx, cy, rx, ry, zone.mode || defaultMode, blurStrength);

    if (showZoneOutlines) {
      const isSelected = zone.id === selectedZoneId;
      ctx.save();
      ctx.strokeStyle = isSelected ? '#34d399' : 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = isSelected ? Math.max(2.5, targetW / 320) : Math.max(1.5, targetW / 480);
      ctx.setLineDash(isSelected ? [] : [6, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (includeStamp) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(12, targetH - 30, 212, 20);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLURBUBBLE // EXIF-STRIPPED', 20, targetH - 20);
    ctx.restore();
  }
}

export function exportRedactedPngSnapshot(canvas: HTMLCanvasElement): Promise<{ blob: Blob; filename: string }> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas snapshot encoding failed.'));
          return;
        }
        resolve({
          blob,
          filename: `blurbubble-redacted-${Date.now()}.png`,
        });
      },
      'image/png',
      0.95
    );
  });
}

export function pickSupportedVideoMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'video/webm';
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}
