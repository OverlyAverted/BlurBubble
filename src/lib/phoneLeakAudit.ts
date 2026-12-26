/**
 * Real On-Device Phone & Browser Privacy Leak Audit
 *
 * Runs genuine client-side browser probes (zero auto-upload) to reveal what
 * passive tracking surfaces websites, apps, and ad networks can read today.
 */

import { probeOnnxWebGpuCapabilities } from './onnxWebGpuProbe';

export type LeakAuditStatus = 'exposure' | 'caution' | 'protected' | 'unavailable';

export interface LeakAuditFinding {
  id: string;
  title: string;
  group: 'fingerprint' | 'network' | 'sensors' | 'permissions' | 'ai_hardware';
  status: LeakAuditStatus;
  evidence: string;
  whyItMatters: string;
  howToFix: string;
}

export interface LeakAuditReport {
  checkedAt: string;
  runtime: 'browser' | 'node_ssr';
  webNnPresent: boolean;
  webGpuReady: boolean;
  findings: LeakAuditFinding[];
  summary: {
    exposure: number;
    caution: number;
    protected: number;
    unavailable: number;
  };
}

function summarize(findings: LeakAuditFinding[]): LeakAuditReport['summary'] {
  return findings.reduce(
    (acc, f) => {
      acc[f.status] += 1;
      return acc;
    },
    { exposure: 0, caution: 0, protected: 0, unavailable: 0 },
  );
}

function fnv1a32(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function probeCanvasHash(): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 44;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.textBaseline = 'top';
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 220, 44);
    ctx.fillStyle = '#34d399';
    ctx.fillText('BB-Audit-2026', 6, 8);
    ctx.beginPath();
    ctx.arc(170, 22, 12, 0, Math.PI * 1.5);
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();
    return fnv1a32(canvas.toDataURL());
  } catch {
    return null;
  }
}

function probeWebGlRenderer(): string | null {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return null;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return 'WebGL active (renderer masked)';
    const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return renderer ? renderer.slice(0, 72) : 'WebGL active (empty)';
  } catch {
    return null;
  }
}

async function probePermission(name: string): Promise<PermissionState | 'unsupported'> {
  try {
    if (!navigator.permissions || typeof navigator.permissions.query !== 'function') {
      return 'unsupported';
    }
    const res = await navigator.permissions.query({ name: name as PermissionName });
    return res.state;
  } catch {
    return 'unsupported';
  }
}

async function probeWebRtcLocalIpLeak(): Promise<'masked_or_none' | 'local_candidate_exposed' | 'unsupported'> {
  const RTC =
    typeof window !== 'undefined'
      ? window.RTCPeerConnection ||
        (window as unknown as { webkitRTCPeerConnection?: typeof RTCPeerConnection }).webkitRTCPeerConnection
      : undefined;
  if (!RTC) return 'unsupported';

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: 'masked_or_none' | 'local_candidate_exposed') => {
      if (settled) return;
      settled = true;
      try {
        pc.close();
      } catch {
        // ignore close errors
      }
      resolve(result);
    };

    const pc = new RTC({ iceServers: [] });
    try {
      pc.createDataChannel('audit');
      const timer = window.setTimeout(() => finish('masked_or_none'), 1200);
      pc.onicecandidate = (ev) => {
        if (!ev.candidate?.candidate) return;
        const cand = ev.candidate.candidate;
        // Look for raw IPv4 RFC1918 private LAN addresses (not obfuscated .local mDNS)
        if (/\b(192\.168|10\.|172\.(1[6-9]|2\d|3[0-1]))\.\d+\.\d+\b/.test(cand) && !cand.includes('.local')) {
          window.clearTimeout(timer);
          finish('local_candidate_exposed');
        }
      };
      void pc
        .createOffer()
        .then((offer) => pc.setLocalDescription(offer))
        .catch(() => {
          window.clearTimeout(timer);
          finish('masked_or_none');
        });
    } catch {
      finish('masked_or_none');
    }
  });
}

export async function runPhoneLeakAudit(): Promise<LeakAuditReport> {
  const checkedAt = new Date().toISOString();

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    const findings: LeakAuditFinding[] = [
      {
        id: 'ssr-only',
        title: 'Browser audit unavailable during server render',
        group: 'fingerprint',
        status: 'unavailable',
        evidence: 'Run this check inside your phone or desktop browser.',
        whyItMatters: 'Client sensors and graphics probes require a live browser runtime.',
        howToFix: 'Open BlurBubble in your browser and tap Run Check.',
      },
    ];
    return {
      checkedAt,
      runtime: 'node_ssr',
      webNnPresent: false,
      webGpuReady: false,
      findings,
      summary: summarize(findings),
    };
  }

  const findings: LeakAuditFinding[] = [];
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    globalPrivacyControl?: boolean;
    ml?: { createContext?: unknown };
    connection?: { effectiveType?: string; saveData?: boolean };
  };

  // 1. Canvas & WebGL hardware fingerprinting
  const canvasHash = probeCanvasHash();
  findings.push({
    id: 'canvas-fp',
    title: 'Canvas Graphics Fingerprint',
    group: 'fingerprint',
    status: canvasHash ? 'caution' : 'protected',
    evidence: canvasHash ? `Local hash: ${canvasHash} (read silently without prompt)` : 'Canvas readout blocked.',
    whyItMatters: 'Sites render invisible text/shapes to build a repeatable ID tied to your GPU, fonts, and OS.',
    howToFix: 'Use Firefox Enhanced Tracking Protection, Brave Shields, or Safari private browsing to randomize canvas noise.',
  });

  const webglRenderer = probeWebGlRenderer();
  findings.push({
    id: 'webgl-renderer',
    title: 'GPU / WebGL Hardware String',
    group: 'fingerprint',
    status: webglRenderer && !webglRenderer.includes('masked') ? 'caution' : webglRenderer ? 'protected' : 'unavailable',
    evidence: webglRenderer || 'WebGL unavailable.',
    whyItMatters: 'Exact GPU strings narrow down device model across browsing sessions without cookies.',
    howToFix: 'Enable resist-fingerprinting protections in your browser or use a privacy-focused browser profile.',
  });

  // 2. Hardware entropy & GPC opt-out header
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null;
  const memGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
  findings.push({
    id: 'device-entropy',
    title: 'Hardware & Timezone Traits',
    group: 'fingerprint',
    status: cores || memGb ? 'caution' : 'protected',
    evidence: [
      cores ? `${cores} CPU threads` : null,
      memGb ? `${memGb} GB RAM hint` : null,
      `TZ: ${tz}`,
    ]
      .filter(Boolean)
      .join(' · '),
    whyItMatters: 'Combining CPU cores, memory hint, screen size, and timezone sharply increases browser uniqueness.',
    howToFix: 'Keep browser updated and avoid unnecessary extensions that expose extra font or device hints.',
  });

  const gpcOn = nav.globalPrivacyControl === true;
  const dntOn = nav.doNotTrack === '1';
  findings.push({
    id: 'gpc-signal',
    title: 'Global Privacy Control (GPC) Opt-Out',
    group: 'network',
    status: gpcOn ? 'protected' : 'exposure',
    evidence: gpcOn ? 'GPC signal active (enforced in CA, CO, and EU frameworks).' : dntOn ? 'Only legacy Do Not Track sent (widely ignored).' : 'No automated browser opt-out signal sent.',
    whyItMatters: 'GPC legally instructs participating websites not to sell or share your browsing data in several jurisdictions.',
    howToFix: 'Turn on Global Privacy Control in Firefox, Brave, DuckDuckGo, or add a lightweight GPC extension.',
  });

  // 3. WebRTC local LAN IP leak probe
  const rtcResult = await probeWebRtcLocalIpLeak();
  findings.push({
    id: 'webrtc-leak',
    title: 'WebRTC Private LAN IP Exposure',
    group: 'network',
    status: rtcResult === 'local_candidate_exposed' ? 'exposure' : rtcResult === 'masked_or_none' ? 'protected' : 'unavailable',
    evidence:
      rtcResult === 'local_candidate_exposed'
        ? 'Raw private IPv4 address exposed via ICE candidate.'
        : rtcResult === 'masked_or_none'
          ? 'No raw private IPv4 leaked (mDNS obfuscation or blocked).'
          : 'WebRTC unavailable.',
    whyItMatters: 'Unmasked WebRTC candidates can reveal your local LAN IP even behind certain VPN configurations.',
    howToFix: 'Enable WebRTC IP handling protection in browser settings or your VPN app.',
  });

  // 4. Live permissions snapshot
  for (const perm of [
    { name: 'geolocation', label: 'Location (GPS) Permission' },
    { name: 'camera', label: 'Camera Permission' },
    { name: 'microphone', label: 'Microphone Permission' },
    { name: 'notifications', label: 'Notifications Permission' },
  ]) {
    const state = await probePermission(perm.name);
    findings.push({
      id: `perm-${perm.name}`,
      title: perm.label,
      group: 'permissions',
      status: state === 'granted' ? 'caution' : state === 'denied' ? 'protected' : state === 'prompt' ? 'protected' : 'unavailable',
      evidence:
        state === 'granted'
          ? 'Currently granted to this origin.'
          : state === 'denied'
            ? 'Blocked by browser.'
            : state === 'prompt'
              ? 'Protected behind explicit prompt.'
              : 'Not queryable on this browser.',
      whyItMatters: 'Persistent grants allow instant capture whenever a page is open. Only grant when actively needed.',
      howToFix: 'iOS Settings → Privacy & Security, or Android Settings → Security & Privacy → Permission Manager.',
    });
  }

  // 5. Motion, Magnetometer & Radio API surface
  const hasMotion = 'DeviceMotionEvent' in window;
  const hasMagnetometer = 'Magnetometer' in window;
  findings.push({
    id: 'sensors-motion',
    title: 'Motion / Magnetometer Sensor Surface',
    group: 'sensors',
    status: hasMagnetometer ? 'caution' : hasMotion ? 'protected' : 'unavailable',
    evidence: hasMagnetometer
      ? 'Generic Magnetometer API exposed (indoor magnetic fingerprinting risk if permitted).'
      : hasMotion
        ? 'DeviceMotion present (iOS/modern browsers gate behind permission).'
        : 'Motion APIs not exposed.',
    whyItMatters: 'Raw accelerometer, gyro, and compass streams can fingerprint indoor locations or walking gait.',
    howToFix: 'Deny motion & orientation access for sites that do not need AR or compass features.',
  });

  const hasWebBt = 'bluetooth' in nav;
  const hasWebNfc = 'NDEFReader' in window;
  findings.push({
    id: 'radio-apis',
    title: 'Browser Radio APIs (BLE & NFC)',
    group: 'sensors',
    status: 'protected',
    evidence: `Web Bluetooth: ${hasWebBt ? 'available (picker-gated)' : 'unavailable'} · Web NFC: ${hasWebNfc ? 'available (tap-gated)' : 'unavailable'}`,
    whyItMatters: 'Modern browsers block silent background BLE/NFC reads; explicit user gestures protect you on the web.',
    howToFix: 'Keep Bluetooth and NFC off when unused; disable unnecessary app permissions on Android/iOS.',
  });

  // 6. On-Device AI hardware readiness (WebGPU + WebNN NPU)
  const gpuReport = await probeOnnxWebGpuCapabilities();
  const webNnPresent = Boolean(nav.ml && typeof nav.ml.createContext === 'function');
  findings.push({
    id: 'ai-accelerator',
    title: 'On-Device AI Acceleration (WebGPU / WebNN)',
    group: 'ai_hardware',
    status: gpuReport.webGpuAdapterAvailable || webNnPresent ? 'protected' : 'unavailable',
    evidence: `WebGPU: ${gpuReport.webGpuAdapterAvailable ? gpuReport.adapterVendorHint || 'Ready' : 'No adapter'} · WebNN NPU: ${webNnPresent ? 'API present' : 'Not exposed yet'}`,
    whyItMatters: 'Local GPU/NPU acceleration lets privacy apps blur faces and analyze media on your phone with zero cloud uploads.',
    howToFix: 'Keep Chrome, Edge, or Safari up to date to unlock hardware-accelerated private AI.',
  });

  return {
    checkedAt,
    runtime: 'browser',
    webNnPresent,
    webGpuReady: gpuReport.webGpuAdapterAvailable,
    findings,
    summary: summarize(findings),
  };
}
