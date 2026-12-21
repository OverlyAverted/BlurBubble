import { Activity, Battery, Lock, Radio, RefreshCw, Server, Volume2, Zap } from 'lucide-react';

export type OemSandboxScenario = 'commute' | 'office' | 'cafe' | 'concert';

interface OemSandboxPanelProps {
  sandboxScenario: OemSandboxScenario;
  setSandboxScenario: (scenario: OemSandboxScenario) => void;
  sandboxFeaturesEnabled: boolean;
  setSandboxFeaturesEnabled: (enabled: boolean) => void;
  sandboxIsRunning: boolean;
  onRunSandbox: () => void;
  sandboxProgress: number;
  setSandboxProgress: (progress: number) => void;
  sandboxBatteryLevel: number;
  sandboxLogs: string[];
}

export function OemSandboxPanel({
  sandboxScenario,
  setSandboxScenario,
  sandboxFeaturesEnabled,
  setSandboxFeaturesEnabled,
  sandboxIsRunning,
  onRunSandbox,
  sandboxProgress,
  setSandboxProgress,
  sandboxBatteryLevel,
  sandboxLogs,
}: OemSandboxPanelProps) {
  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          Real-World Deployment Stress Testing &amp; Diagnostics
        </h3>
        <p className="text-xs text-slate-400 mt-1 font-sans">
          Simulate challenging environmental RF conditions (congestion, clock drift, duty-cycle battery drain, high SPL noise) and compare baseline vs. hardened BlurBubble mitigations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
            <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">
              1. Select Simulation Environment
            </span>

            <div className="space-y-2.5">
              {[
                { id: 'commute', title: 'Morning Commute (Subway)', tag: 'Congestion', desc: 'High density crowd causing BLE packet collisions and metal signal attenuation.', icon: Radio },
                { id: 'office', title: 'Boardroom Meeting (Clock Drift)', tag: 'Out of Sync', desc: 'Camera hub clock offset from rotating token by over 90 seconds.', icon: Lock },
                { id: 'cafe', title: 'Outdoor Cafe (Battery Drain)', tag: 'Power', desc: 'Continuous active 50Hz BLE scanning exhausts wearable battery reserves.', icon: Battery },
                { id: 'concert', title: 'Concert Arena (Acoustic Pressure)', tag: 'Noise', desc: '104 dBA subwoofer SPL and human body attenuation along 2.4GHz paths.', icon: Volume2 },
              ].map((s) => {
                const Icon = s.icon;
                const active = sandboxScenario === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSandboxScenario(s.id as OemSandboxScenario);
                      setSandboxProgress(0);
                    }}
                    disabled={sandboxIsRunning}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'bg-cyan-950/20 border-cyan-500/30 text-white'
                        : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:bg-slate-900/30 hover:border-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                    <div className="space-y-1">
                      <div className="text-xs font-bold flex items-center gap-2">
                        <span>{s.title}</span>
                        <span className="text-[9px] font-mono uppercase text-cyan-400/80">&middot; {s.tag}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-sans leading-normal">{s.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
            <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">
              2. Configure Software Protections
            </span>

            <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <label className="text-xs font-bold text-white block">Production Firmware Features</label>
                  <span className="text-[9px] text-slate-400 block font-sans">
                    {sandboxFeaturesEnabled ? 'All production mitigations active.' : 'Testing raw baseline implementation.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSandboxFeaturesEnabled(!sandboxFeaturesEnabled)}
                  disabled={sandboxIsRunning}
                  className={`w-10 h-6 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    sandboxFeaturesEnabled ? 'bg-cyan-500' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      sandboxFeaturesEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="border-t border-slate-900 pt-3 space-y-2 text-[10px] font-mono">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Decentralized TDMA slotting:</span>
                  <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                    {sandboxFeaturesEnabled ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Sliding Time-Window Buffer:</span>
                  <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                    {sandboxFeaturesEnabled ? 'ACTIVE (+/-5m)' : 'INACTIVE'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Camera-API Duty Cycling:</span>
                  <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                    {sandboxFeaturesEnabled ? 'ACTIVE (1%)' : 'INACTIVE'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Spread-Spectrum Acoustic:</span>
                  <span className={sandboxFeaturesEnabled ? 'text-cyan-400' : 'text-slate-600'}>
                    {sandboxFeaturesEnabled ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRunSandbox}
              disabled={sandboxIsRunning}
              className={`w-full py-3 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
                sandboxIsRunning
                  ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 border-transparent text-white shadow-lg'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {sandboxIsRunning ? `Simulating Run... (${sandboxProgress}%)` : 'Trigger Simulated Day Test Run'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
              <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Compliance Score</span>
              <div className="space-y-1">
                <span
                  className={`text-2xl font-black font-mono tracking-tight tabular-nums ${
                    sandboxProgress === 0 ? 'text-slate-400' : sandboxFeaturesEnabled ? 'text-emerald-400' : 'text-rose-500'
                  }`}
                >
                  {sandboxProgress === 0
                    ? '---'
                    : sandboxFeaturesEnabled
                      ? '100%'
                      : sandboxScenario === 'commute'
                        ? '58%'
                        : sandboxScenario === 'office'
                          ? '40%'
                          : sandboxScenario === 'cafe'
                            ? '0%'
                            : '48%'}
                </span>
                <span
                  className={`text-[9px] font-mono font-bold uppercase block ${
                    sandboxProgress === 0 ? 'text-slate-500' : sandboxFeaturesEnabled ? 'text-emerald-500/80' : 'text-rose-500'
                  }`}
                >
                  {sandboxProgress === 0 ? 'Awaiting Test' : sandboxFeaturesEnabled ? 'SECURED (PASS)' : 'CRITICAL LEAK'}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
              <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Packet Delivery</span>
              <div className="space-y-1">
                <div className="flex items-baseline gap-0.5 tabular-nums">
                  <span className="text-2xl font-bold text-white font-mono">
                    {sandboxProgress === 0
                      ? '99.8'
                      : sandboxFeaturesEnabled
                        ? '99.8'
                        : sandboxScenario === 'commute'
                          ? '55'
                          : sandboxScenario === 'office'
                            ? '4'
                            : sandboxScenario === 'cafe'
                              ? '0'
                              : '15'}
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">%</span>
                </div>
                <span className="text-[9px] text-slate-400 font-sans block">
                  {sandboxProgress === 0 ? 'System Idle' : sandboxFeaturesEnabled ? 'Optimal reception' : 'Heavily dropped'}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
              <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Battery Live</span>
              <div className="space-y-1">
                <div className="flex items-baseline gap-0.5 tabular-nums">
                  <span className="text-2xl font-bold text-white font-mono">{sandboxBatteryLevel}</span>
                  <span className="text-[9px] text-slate-500 font-mono">%</span>
                </div>
                <span className="text-[9px] text-slate-400 font-sans block">
                  {sandboxFeaturesEnabled ? 'Power save active' : 'Scanning drain'}
                </span>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between h-28">
              <span className="text-[9px] text-slate-500 font-bold uppercase font-mono">Signal Attenuation</span>
              <div className="space-y-1">
                <div className="flex items-baseline gap-0.5 tabular-nums">
                  <span className="text-2xl font-bold text-white font-mono">
                    {sandboxProgress === 0
                      ? '-2'
                      : sandboxFeaturesEnabled
                        ? '-2'
                        : sandboxScenario === 'commute'
                          ? '-15'
                          : sandboxScenario === 'office'
                            ? '-1'
                            : sandboxScenario === 'cafe'
                              ? '-3'
                              : '-22'}
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">dBm</span>
                </div>
                <span className="text-[9px] text-slate-400 font-sans block">
                  {sandboxScenario === 'commute' ? 'Metal structure' : sandboxScenario === 'concert' ? 'Body block' : 'Clear sight'}
                </span>
              </div>
            </div>
          </div>

          {sandboxIsRunning && (
            <div className="bg-slate-900/60 border border-slate-800/80 p-4 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-400 flex items-center gap-1.5 tabular-nums">
                  <RefreshCw className="w-3 h-3 text-cyan-400 animate-spin" />
                  Testing scenario progression: {sandboxProgress}%
                </span>
                <span className="text-slate-500 font-bold">{sandboxScenario.toUpperCase()} RUNNING</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full rounded-full transition-all duration-200"
                  style={{ width: `${sandboxProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <span className="text-[10px] text-slate-500 font-bold uppercase font-mono flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-cyan-500" />
                Real-World Stress-Test Log
              </span>
              <span className="text-[9px] font-mono text-slate-500">STABILITY_DIAG_OK</span>
            </div>

            <div className="bg-slate-950 h-64 overflow-y-auto font-mono text-xs space-y-2.5 pt-1 scrollbar-thin">
              {sandboxLogs.map((log, i) => (
                <div
                  key={i}
                  className={`leading-relaxed border-l-2 pl-3.5 ${
                    log.includes('[FAIL]') || log.includes('[CRITICAL]')
                      ? 'border-rose-500 text-rose-400/90'
                      : log.includes('[WARNING]')
                        ? 'border-amber-500 text-amber-400/90'
                        : log.includes('[SUCCESS]') || log.includes('[RESOLVED]') || log.includes('[SECURED]')
                          ? 'border-emerald-500 text-emerald-400/90'
                          : 'border-slate-800 text-slate-300'
                  }`}
                >
                  {log}
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-3 border-t border-slate-900">
              <span>Telemetry Feed: 115200 bps</span>
              <span className="text-slate-600">UTC TIMESTAMP REFERENCE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
