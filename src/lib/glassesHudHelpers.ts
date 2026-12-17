import React from 'react';
import { PrivacyLevel } from '../types';

export function playHudSound(type: 'beep' | 'success' | 'sweep' | 'shutdown' | 'alarm' | 'static') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'sweep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'shutdown') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.7);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } else if (type === 'alarm') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(350, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'static') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90 + Math.random() * 20, ctx.currentTime);
      gain.gain.setValueAtTime(0.02, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch {
    // Audio context blocked
  }
}

export function mapCoordsWithAspectCrop(cx: number, cy: number, vWidth: number, vHeight: number) {
  const r_video = vWidth / vHeight;
  const r_container = 16 / 9;

  let screenX = (cx / vWidth) * 100;
  let screenY = (cy / vHeight) * 100;

  if (r_video > r_container) {
    const crop_fraction_x = (1 - r_container / r_video) / 2;
    screenX = ((cx / vWidth - crop_fraction_x) / (r_container / r_video)) * 100;
  } else if (r_video < r_container) {
    const crop_fraction_y = (1 - r_video / r_container) / 2;
    screenY = ((cy / vHeight - crop_fraction_y) / (r_video / r_container)) * 100;
  }

  return { x: screenX, y: screenY };
}

export function getOverlayStyles(level: PrivacyLevel): React.CSSProperties {
  switch (level) {
    case 'magic_removal':
      return {
        backgroundImage: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.25), rgba(15, 23, 42, 0.4))',
        backdropFilter: 'blur(28px) saturate(1.4)',
        WebkitBackdropFilter: 'blur(28px) saturate(1.4)',
        boxShadow: '0 0 20px rgba(16, 185, 129, 0.35)',
        border: '1.5px solid rgba(16, 185, 129, 0.6)',
      };
    case 'strict_blur':
      return {
        backdropFilter: 'blur(22px) saturate(160%) contrast(108%) brightness(1.05)',
        WebkitBackdropFilter: 'blur(22px) saturate(160%) contrast(108%) brightness(1.05)',
        background: 'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.25) 0%, rgba(15, 23, 42, 0.25) 70%, rgba(52, 211, 153, 0.2) 100%)',
        boxShadow: '0 0 25px rgba(52, 211, 153, 0.35), inset 0 0 15px rgba(255, 255, 255, 0.3)',
        border: '1.5px solid rgba(52, 211, 153, 0.65)',
      };
    case 'pixelate':
      return {
        backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.3) 2px, transparent 0)',
        backgroundSize: '10px 10px',
        backdropFilter: 'blur(12px) saturate(140%) brightness(1.02)',
        WebkitBackdropFilter: 'blur(12px) saturate(140%) brightness(1.02)',
        background: 'rgba(15, 23, 42, 0.35)',
        boxShadow: '0 0 20px rgba(245, 158, 11, 0.4)',
        border: '1.5px solid rgba(245, 158, 11, 0.5)',
      };
    case 'emoji':
      return {
        backdropFilter: 'blur(14px) saturate(150%)',
        WebkitBackdropFilter: 'blur(14px) saturate(150%)',
        background: 'rgba(15, 23, 42, 0.35)',
        border: '1.5px dashed #3b82f6',
        boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
      };
    case 'black_bar':
      return {};
    default:
      return {};
  }
}
