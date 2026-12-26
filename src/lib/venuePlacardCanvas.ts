import { formatPrivacyModeLabel, LicenseTrack } from './venueCompliance';

export interface RenderVenuePlacardOptions {
  qrDataUrl: string;
  audienceTag: string;
  venueTitle: string;
  privacyLevel: Parameters<typeof formatPrivacyModeLabel>[0];
  rangeMeters: number;
  recommendedAnchors: number;
  signerShortId: string;
  signedAtIso: string;
  contactEmail: string;
  licenseTrack: LicenseTrack;
}

export async function renderVenuePlacardPngBlob(opts: RenderVenuePlacardOptions): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // High-contrast doorway placard palette (dark slate + emerald frame)
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, canvas.width - 128, canvas.height - 128);

  // Top protocol bar
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('BLURBUBBLE · BB-BLE-v1 SAFE ZONE', 100, 140);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '24px monospace';
  ctx.fillText(`SECTOR: ${opts.audienceTag.toUpperCase()}`, 100, 185);

  // Headline venue name (wrapped cleanly)
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px sans-serif';
  const title = opts.venueTitle.slice(0, 64);
  const words = title.split(' ');
  let line = '';
  let y = 285;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > 980) {
      ctx.fillText(line, 100, y);
      line = word;
      y += 66;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, 100, y);
  }

  // Protection summary box
  const boxTop = y + 48;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(100, boxTop, 1000, 210);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(100, boxTop, 1000, 210);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`AUTO FILTER: ${formatPrivacyModeLabel(opts.privacyLevel).toUpperCase()}`, 132, boxTop + 56);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '26px monospace';
  ctx.fillText(
    `RADIUS: ${opts.rangeMeters}M   •   ANCHORS: ${opts.recommendedAnchors}   •   BLE UUID: 0xFE69 / 0xFD70`,
    132,
    boxTop + 112
  );
  ctx.fillStyle = '#94a3b8';
  ctx.font = '23px sans-serif';
  ctx.fillText(
    'Compliant smart glasses & AI cameras honor visitor opt-out tokens automatically.',
    132,
    boxTop + 165
  );

  // Scannable QR card in center
  const qrImg = new Image();
  qrImg.src = opts.qrDataUrl;
  await new Promise<void>((resolve, reject) => {
    qrImg.onload = () => resolve();
    qrImg.onerror = () => reject(new Error('QR image draw failed'));
  });

  const qrSize = 540;
  const qrX = (canvas.width - qrSize) / 2;
  const qrY = boxTop + 260;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Footer verification instructions
  const footerY = qrY + qrSize + 75;
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN QR IN BLURBUBBLE PASSPORT VERIFIER TO AUTHENTICATE', canvas.width / 2, footerY);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '24px monospace';
  ctx.fillText(
    `ECDSA P-256 SIGNER: ${opts.signerShortId}   |   ${new Date(opts.signedAtIso).toISOString().slice(0, 10)}`,
    canvas.width / 2,
    footerY + 46
  );

  ctx.fillStyle = '#64748b';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    `Contact: ${opts.contactEmail.trim() || 'overly.averted@icloud.com'}  •  ${
      opts.licenseTrack === 'gpl_community' ? 'GNU GPLv3 Community Safe Zone' : 'BlurBubble Commercial Venue License'
    }`,
    canvas.width / 2,
    1505
  );
  ctx.textAlign = 'left';

  return await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}
