import { Cpu, Download, Glasses, Nfc, Radar } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  buildGlassesSdkContract,
  buildMatterEsp32C6Manifest,
  buildNfcDoorwayPayload,
  compareRangingAccuracy,
  isWebNfcSupported,
  writeNfcDoorwayTag,
  type RangingComparison,
} from '../../lib/nfcDoorwayTag';

interface HardwareEcosystemPanelProps {
  venueName: string;
  presetId: string;
  rangeMeters: number;
  privacyLevel: string;
  onDownloadFile: (filename: string, content: string, mime: string) => void;
  onBanner: (msg: string) => void;
}

export const HardwareEcosystemPanel: React.FC<HardwareEcosystemPanelProps> = ({
  venueName,
  presetId,
  rangeMeters,
  privacyLevel,
  onDownloadFile,
  onBanner,
}) => {
  const [environment, setEnvironment] = useState<RangingComparison['environment']>('indoor_office');
  const [nfcStatus, setNfcStatus] = useState<string | null>(null);
  const webNfcReady = useMemo(() => isWebNfcSupported(), []);

  const payload = useMemo(
    () =>
      buildNfcDoorwayPayload({
        origin: typeof window !== 'undefined' ? window.location.origin : 'https://blurbubble.local',
        presetId,
        venueName,
        rangeMeters,
        privacyLevel,
      }),
    [presetId, venueName, rangeMeters, privacyLevel]
  );

  const ranging = useMemo(
    () => compareRangingAccuracy(rangeMeters, environment),
    [rangeMeters, environment]
  );

  const handleWriteNfc = async () => {
    const res = await writeNfcDoorwayTag(payload);
    setNfcStatus(res.message);
    onBanner(res.message);
  };

  const handleExportMatterManifest = () => {
    const manifest = buildMatterEsp32C6Manifest({ venueName, txRangeMeters: rangeMeters });
    onDownloadFile(
      `blurbubble-matter-esp32c6-${presetId}.json`,
      JSON.stringify(manifest, null, 2),
      'application/json'
    );
    onBanner('Exported ESP32-C6 Matter/Thread doorway beacon manifest.');
  };

  const handleExportGlassesSdk = () => {
    const contract = buildGlassesSdkContract();
    onDownloadFile(
      'blurbubble-glasses-sdk-contract.json',
      JSON.stringify(contract, null, 2),
      'application/json'
    );
    onBanner('Exported BB-BLE-v1 smart-glasses companion SDK contract.');
  };

  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Nfc className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">
            Hardware Ecosystem: Web NFC, UWB Ranging &amp; Matter/ESP32-C6
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {webNfcReady ? 'Web NFC Detected' : 'Android Chrome for Live NFC Write'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* NFC Doorway Tag */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-300">
            <Nfc className="w-3.5 h-3.5" />
            <span>NFC Doorway Sticker (NDEF)</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Program an NTAG213/215 sticker so visitors tap once to load this Safe-Zone preset.
          </p>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-[10px] font-mono text-emerald-300 break-all">
            {payload.url}
          </div>
          <button
            id="btn-write-nfc-tag"
            type="button"
            onClick={() => void handleWriteNfc()}
            className="w-full py-2 rounded-lg text-xs font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 transition cursor-pointer"
          >
            {webNfcReady ? 'Write to Physical NFC Tag' : 'Check NFC & Copy Guide'}
          </button>
          {nfcStatus && <p className="text-[10px] font-mono text-slate-300">{nfcStatus}</p>}
        </div>

        {/* UWB vs BLE Ranging */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-sky-300">
            <Radar className="w-3.5 h-3.5" />
            <span>UWB vs BLE Boundary Precision</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['open_line', 'indoor_office', 'dense_crowd'] as const).map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => setEnvironment(env)}
                className={`py-1.5 px-1 rounded-lg text-[9px] font-mono font-bold border transition cursor-pointer ${
                  environment === env
                    ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {env === 'open_line' ? 'Open' : env === 'indoor_office' ? 'Indoor' : 'Crowd'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
              <div className="text-slate-500 text-[9px]">BLE RSSI Error</div>
              <div className="text-amber-300 font-bold">±{ranging.bleErrorMeters}m</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
              <div className="text-slate-500 text-[9px]">UWB Error</div>
              <div className="text-emerald-400 font-bold">±{ranging.uwbErrorMeters}m ({ranging.precisionGainFactor}x)</div>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 leading-snug">{ranging.recommendation}</p>
        </div>

        {/* Matter / ESP32-C6 + Smart Glasses SDK */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300">
            <Cpu className="w-3.5 h-3.5" />
            <span>Matter / ESP32-C6 &amp; Glasses SDK</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Download hardware-ready JSON specs for Thread/Matter doorway beacons and optical companion SDK targets.
          </p>
          <div className="space-y-2">
            <button
              id="btn-export-matter-manifest"
              type="button"
              onClick={handleExportMatterManifest}
              className="w-full py-2 px-3 rounded-lg text-[11px] font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export ESP32-C6 Matter Manifest</span>
            </button>
            <button
              id="btn-export-glasses-sdk"
              type="button"
              onClick={handleExportGlassesSdk}
              className="w-full py-2 px-3 rounded-lg text-[11px] font-mono font-bold bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Glasses className="w-3.5 h-3.5 text-amber-300" />
              <span>Export Glasses SDK Contract</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
