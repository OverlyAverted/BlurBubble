export type ObstructionPreset = 'los' | 'pocket' | 'drywall' | 'concrete';

export interface RfLinkQualityInfo {
  label: 'MUTED' | 'EXCELLENT' | 'GOOD' | 'MARGINAL' | 'CRITICAL';
  colorClass: string;
  barColor: string;
  desc: string;
}

export interface RfLinkBudgetResult {
  txPowerDbm: number;
  rxSensitivityDbm: number;
  distanceMeters: number;
  pathLossDb: number;
  obstructionLossDb: number;
  rslDbm: number;
  linkMarginDb: number;
  gaugePercent: number;
  quality: RfLinkQualityInfo;
}

export function getObstructionPresetDb(preset: ObstructionPreset): number {
  if (preset === 'los') return 0.0;
  if (preset === 'pocket') return 4.5;
  if (preset === 'drywall') return 10.5;
  return 22.0;
}

export function inferObstructionPreset(db: number): ObstructionPreset {
  if (db <= 0) return 'los';
  if (db <= 6) return 'pocket';
  if (db <= 15) return 'drywall';
  return 'concrete';
}

export function computeRfLinkBudget(opts: {
  isBroadcasting: boolean;
  rangeMeters: number;
  customObstructionDb: number;
  txPowerDbm?: number;
  rxSensitivityDbm?: number;
}): RfLinkBudgetResult {
  const txPowerDbm = opts.txPowerDbm ?? 4.0;
  const rxSensitivityDbm = opts.rxSensitivityDbm ?? -95.0;
  const distanceMeters = opts.rangeMeters || 12;

  const pathLossDb = Math.max(0, 40.2 + 20 * Math.log10(Math.max(distanceMeters, 0.5)));
  const obstructionLossDb = opts.customObstructionDb;

  const rslDbm = opts.isBroadcasting
    ? Math.round((txPowerDbm - pathLossDb - obstructionLossDb) * 10) / 10
    : -120.0;

  const linkMarginDb = opts.isBroadcasting
    ? Math.round((rslDbm - rxSensitivityDbm) * 10) / 10
    : 0.0;

  const gaugePercent = opts.isBroadcasting
    ? Math.min(100, Math.max(0, ((rslDbm - rxSensitivityDbm) / (-30 - rxSensitivityDbm)) * 100))
    : 0;

  let quality: RfLinkQualityInfo;
  if (!opts.isBroadcasting) {
    quality = {
      label: 'MUTED',
      colorClass: 'text-slate-500 bg-slate-800/80 border-slate-700',
      barColor: 'bg-slate-700',
      desc: 'Broadcasting is disabled. Transmitter output is 0 mW.'
    };
  } else if (rslDbm >= -65) {
    quality = {
      label: 'EXCELLENT',
      colorClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40',
      barColor: 'bg-emerald-400 shadow-[0_0_10px_#34d399]',
      desc: 'High-power field saturation across the 2.44 GHz BLE perimeter.'
    };
  } else if (rslDbm >= -78) {
    quality = {
      label: 'GOOD',
      colorClass: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/40',
      barColor: 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]',
      desc: 'Reliable link coverage with sufficient fade margin across the perimeter.'
    };
  } else if (rslDbm >= -88) {
    quality = {
      label: 'MARGINAL',
      colorClass: 'text-amber-400 bg-amber-500/15 border-amber-500/40',
      barColor: 'bg-amber-400 shadow-[0_0_8px_#f59e0b]',
      desc: 'Near detection boundary. Dense obstructions may cause intermittent packet loss.'
    };
  } else {
    quality = {
      label: 'CRITICAL',
      colorClass: 'text-rose-400 bg-rose-500/15 border-rose-500/40',
      barColor: 'bg-rose-500 shadow-[0_0_8px_#f43f5e]',
      desc: 'Signal is near or below receiver threshold (-95 dBm). Recommend boosting TX or reducing distance.'
    };
  }

  return {
    txPowerDbm,
    rxSensitivityDbm,
    distanceMeters,
    pathLossDb,
    obstructionLossDb,
    rslDbm,
    linkMarginDb,
    gaugePercent,
    quality
  };
}
