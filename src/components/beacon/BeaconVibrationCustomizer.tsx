import { Activity, Check, CheckCircle2, Sliders, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { DEFAULT_VIBRATION_PATTERNS, VibrationPatternPreset } from '../../data/privacyBeaconMocks';
import { DetectionLog } from '../../types';

interface BeaconVibrationCustomizerProps {
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export function BeaconVibrationCustomizer({
  onAddLog,
  playLocalSoundTest,
}: BeaconVibrationCustomizerProps) {
  const [vibrationPatterns, setVibrationPatterns] = useState<Record<string, VibrationPatternPreset>>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_custom_vibrations');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_VIBRATION_PATTERNS;
  });

  const [activeTestingPatternId, setActiveTestingPatternId] = useState<string | null>(null);
  const [visualVibrationTicks, setVisualVibrationTicks] = useState<boolean>(false);
  const [editingPatternId, setEditingPatternId] = useState<string>('critical_battery');
  const [patternInputText, setPatternInputText] = useState<string>('400, 100, 100, 100, 400');
  const [customizerSuccessMsg, setCustomizerSuccessMsg] = useState<string>('');

  const testVibrationPattern = (id: string, pattern: number[]) => {
    if (activeTestingPatternId) return;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }

    setActiveTestingPatternId(id);
    playLocalSoundTest('sonar_chime', 40);

    let currentDelay = 0;

    pattern.forEach((duration, idx) => {
      const isVibrate = idx % 2 === 0;

      if (isVibrate) {
        window.setTimeout(() => {
          setVisualVibrationTicks(true);
        }, currentDelay);

        window.setTimeout(() => {
          setVisualVibrationTicks(false);
        }, currentDelay + duration);
      }

      currentDelay += duration;
    });

    window.setTimeout(() => {
      setActiveTestingPatternId(null);
      setVisualVibrationTicks(false);
    }, currentDelay + 100);
  };

  useEffect(() => {
    if (vibrationPatterns[editingPatternId]) {
      setPatternInputText(vibrationPatterns[editingPatternId].pattern.join(', '));
    }
  }, [editingPatternId, vibrationPatterns]);

  return (
    <div
      id="vibration-alert-customizer"
      className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md"
    >
      <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 shrink-0">
            <span
              className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
              title="Close"
            />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">
            Alert Customizer &amp; Vibration Pattern Configurator
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>HAPTIC ENGINE ACTIVE</span>
        </div>
      </div>

      <div className="p-5 sm:p-6 bg-slate-900/10 space-y-6">
        <p className="text-xs text-slate-400 leading-relaxed">
          Personalize physical haptic feedback pulses transmitted to your smartphone or companion badge. This leverages the
          browser&apos;s native{' '}
          <code className="text-emerald-400 bg-slate-950 px-1 py-0.5 rounded font-mono font-bold">Vibration API</code> with
          custom millisecond sequences.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block font-mono">
              Select Target Event Alert
            </span>
            <div className="space-y-2">
              {Object.entries(vibrationPatterns).map(([id, item]) => {
                const isEditing = editingPatternId === id;
                const isTesting = activeTestingPatternId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setEditingPatternId(id);
                      setCustomizerSuccessMsg('');
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${
                      isEditing
                        ? 'bg-emerald-950/20 border-emerald-500 text-slate-200 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                        : 'bg-slate-950/30 border-slate-850 text-slate-400 hover:border-slate-800 hover:text-slate-300'
                    }`}
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-bold block">{item.name}</span>
                      <span className="text-[9px] text-slate-500 block truncate max-w-[170px]">{item.desc}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className="text-[9px] bg-slate-900 px-1.5 py-0.5 rounded font-mono text-slate-400 border border-slate-800">
                        {item.pattern.length} pulses
                      </span>
                      {isTesting && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 bg-slate-950/40 p-5 border border-slate-850 rounded-xl space-y-5 flex flex-col justify-between">
            {(() => {
              const currentItem = vibrationPatterns[editingPatternId];
              if (!currentItem)
                return <div className="text-slate-500 text-xs font-mono">Select an alert type above.</div>;

              const parsedArr = patternInputText
                .split(',')
                .map((x) => parseInt(x.trim(), 10))
                .filter((x) => !isNaN(x));
              const isValid = parsedArr.length > 0 && parsedArr.every((x) => x >= 0);
              const totalDuration = parsedArr.reduce((a, b) => a + b, 0);

              return (
                <div className="space-y-4">
                  <div className="flex justify-between items-start border-b border-slate-900 pb-3">
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                        Edit Pattern: {currentItem.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{currentItem.desc}</p>
                    </div>
                    <span className="text-[9px] bg-slate-900 text-emerald-400 border border-slate-850 px-2 py-0.5 rounded font-mono font-bold uppercase">
                      Active Customizer
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-slate-950/60 p-4 border border-slate-900 rounded-lg">
                    <div className="md:col-span-4 flex flex-col items-center justify-center p-2">
                      <motion.div
                        animate={
                          visualVibrationTicks
                            ? {
                                scale: [1, 1.15, 0.95, 1.1, 1],
                                rotate: [0, -4, 4, -4, 0],
                                x: [0, -3, 3, -3, 0],
                              }
                            : { scale: 1 }
                        }
                        transition={visualVibrationTicks ? { repeat: Infinity, duration: 0.15 } : {}}
                        className={`w-16 h-16 rounded-full flex items-center justify-center border transition-all duration-100 ${
                          visualVibrationTicks
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
                            : 'bg-slate-900 border-slate-850 text-slate-500'
                        }`}
                      >
                        <Activity className={`w-7 h-7 ${visualVibrationTicks ? 'text-emerald-400' : 'text-slate-500'}`} />
                      </motion.div>
                      <span
                        className={`text-[8px] font-mono mt-2 block font-extrabold uppercase ${
                          visualVibrationTicks ? 'text-emerald-400 animate-pulse' : 'text-slate-500'
                        }`}
                      >
                        {visualVibrationTicks ? '⚡ Buzzing Device ⚡' : 'Standby / Idle'}
                      </span>
                    </div>

                    <div className="md:col-span-8 space-y-2">
                      <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">
                        Dynamic Simulated Signal Stream
                      </span>
                      <div className="p-3 bg-slate-950 border border-slate-900 rounded-lg font-mono text-[10px] text-slate-300 space-y-1.5 relative overflow-hidden">
                        <div className="flex gap-0.5 items-end h-8 overflow-hidden">
                          {parsedArr.map((duration, index) => {
                            const isVibrate = index % 2 === 0;
                            const heightPct = isVibrate
                              ? 'h-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                              : 'h-1 bg-slate-800';
                            const widthPx = Math.min(Math.max(duration / 10, 8), 100);
                            return (
                              <div
                                key={index}
                                style={{ width: `${widthPx}px` }}
                                className={`rounded-t transition-all ${heightPct}`}
                                title={`${isVibrate ? 'Vibrate' : 'Delay'}: ${duration}ms`}
                              />
                            );
                          })}
                          {parsedArr.length === 0 && (
                            <div className="text-slate-500 text-xs italic flex items-center h-full">Empty sequence graph</div>
                          )}
                        </div>
                        <div className="flex justify-between text-[8px] text-slate-500 pt-1 border-t border-slate-900">
                          <span>T = 0ms</span>
                          <span>Total: {totalDuration}ms</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-semibold text-slate-300">Custom Sequence (Milliseconds)</span>
                      <span
                        className={`font-mono font-bold px-1.5 py-0.5 rounded text-[9px] ${
                          isValid
                            ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                            : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
                        }`}
                      >
                        {isValid ? '✅ Formatted Correctly' : '❌ Needs integers (e.g. 200, 100)'}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={patternInputText}
                      onChange={(e) => {
                        setPatternInputText(e.target.value);
                        setCustomizerSuccessMsg('');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                      placeholder="e.g. 200, 100, 200, 100, 400"
                    />
                    <p className="text-[9px] text-slate-500">
                      Enter comma-separated millisecond values. Even slots index vibration intervals, odd slots represent idle
                      pause gaps. E.g. <strong className="text-slate-400 font-mono">400, 100, 100</strong> translates to 400ms
                      buzz, 100ms silence, 100ms buzz.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                      Quick Presets / Inspiration Library
                    </span>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {[
                        { name: 'Long-Short-Long Pulse', pattern: [400, 100, 100, 100, 400] },
                        { name: 'Double Fast Tap', pattern: [100, 50, 100] },
                        { name: 'SOS Urgent Beacon', pattern: [100, 100, 100, 200, 200, 200, 100, 100, 100] },
                        { name: 'Rhythmic Heartbeat', pattern: [80, 80, 80, 300, 80, 80, 80] },
                        { name: 'Single Solid Alert', pattern: [500] },
                      ].map((preset, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => {
                            setPatternInputText(preset.pattern.join(', '));
                            playLocalSoundTest('tactical_click', 50);
                            setCustomizerSuccessMsg('');
                          }}
                          className="p-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 text-[10px] font-semibold text-slate-400 hover:text-slate-200 rounded text-left transition truncate block"
                        >
                          💡 {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {customizerSuccessMsg && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg text-[10px] font-mono flex items-center gap-1.5 animate-fadeIn">
                      <Check className="w-3.5 h-3.5" />
                      {customizerSuccessMsg}
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      disabled={activeTestingPatternId !== null}
                      onClick={() => testVibrationPattern(editingPatternId, parsedArr)}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold font-mono transition flex items-center justify-center gap-1.5 border ${
                        activeTestingPatternId !== null
                          ? 'bg-slate-900/40 border-slate-900 text-slate-600 cursor-not-allowed'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 cursor-pointer'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {activeTestingPatternId === editingPatternId ? 'Simulating Pattern...' : 'Test Pattern'}
                    </button>

                    <button
                      type="button"
                      disabled={!isValid}
                      onClick={() => {
                        if (!isValid) return;
                        const updated = {
                          ...vibrationPatterns,
                          [editingPatternId]: {
                            ...currentItem,
                            pattern: parsedArr,
                          },
                        };
                        setVibrationPatterns(updated);
                        localStorage.setItem('blurbubble_custom_vibrations', JSON.stringify(updated));
                        setCustomizerSuccessMsg(
                          `Successfully saved updated pattern for '${currentItem.name}'! Persistent browser storage active.`
                        );
                        playLocalSoundTest('tactical_click', 80);

                        if (onAddLog) {
                          onAddLog({
                            deviceModel: 'HAPTIC_ENGINE',
                            action: 'discovered',
                            shieldApplied: `VIBRATION PATTERN RECONFIGURED: ${currentItem.name.toUpperCase()} => [${parsedArr.join(
                              ', '
                            )}]`,
                            distance: 0,
                            rotatedId: 'HAPTIC_CONFIG',
                          });
                        }
                      }}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isValid
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-600 cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-slate-900 text-slate-600 border border-slate-950 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Save Updated Pattern
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
