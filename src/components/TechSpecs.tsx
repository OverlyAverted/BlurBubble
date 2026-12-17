import React, { useState, useEffect, lazy, Suspense } from 'react';
import type { CitizenState } from '../types';
import {
  Activity,
  Code,
  Cpu,
  Briefcase,
  Rocket,
  Layers,
  Key,
  Building2,
  Compass,
} from 'lucide-react';

const TimelineSpecsTab = lazy(() =>
  import('./techspecs/TimelineSpecsTab').then((m) => ({ default: m.TimelineSpecsTab })),
);
const DeveloperCodeTab = lazy(() =>
  import('./techspecs/DeveloperCodeTab').then((m) => ({ default: m.DeveloperCodeTab })),
);
const InvestorPitchTab = lazy(() =>
  import('./techspecs/InvestorPitchTab').then((m) => ({ default: m.InvestorPitchTab })),
);
const HardwareRfAudioTab = lazy(() =>
  import('./techspecs/HardwareRfAudioTab').then((m) => ({ default: m.HardwareRfAudioTab })),
);
const OemComplianceTab = lazy(() =>
  import('./techspecs/OemComplianceTab').then((m) => ({ default: m.OemComplianceTab })),
);
const BigTechPortalTab = lazy(() =>
  import('./techspecs/BigTechPortalTab').then((m) => ({ default: m.BigTechPortalTab })),
);
const CryptoVaultTab = lazy(() =>
  import('./techspecs/CryptoVaultTab').then((m) => ({ default: m.CryptoVaultTab })),
);
const VenueComplianceStudio = lazy(() =>
  import('./VenueComplianceStudio').then((m) => ({ default: m.VenueComplianceStudio })),
);

export type TechSpecsTab =
  | 'timeline'
  | 'sdk_code'
  | 'pitch'
  | 'hardware'
  | 'crypto'
  | 'oem'
  | 'portal'
  | 'safe_zone';

type JourneyLens = 'all' | 'venues' | 'protocol' | 'oem';

interface TechSpecsProps {
  activeTab?: TechSpecsTab;
  onTabChange?: (tab: TechSpecsTab) => void;
  cryptoState?: {
    publicKeyBase64: string;
    signatureBase64: string;
    signDurationMs: number;
    verifyDurationMs: number;
    fullFingerprint: string;
    verified: boolean;
    lastRotated: number;
  } | null;
  vocalAlertsEnabled?: boolean;
  onToggleVocalAlerts?: () => void;
  onAddLog?: (log: any) => void;
  citizenState?: CitizenState;
  onUpdateCitizenState?: React.Dispatch<React.SetStateAction<CitizenState>>;
  onOpenGlassesDemo?: () => void;
  onOpenPassport?: () => void;
}

const SIMULATOR_ONLY_TABS: TechSpecsTab[] = ['hardware', 'oem', 'portal', 'pitch', 'timeline'];

const JOURNEY_LENSES: { id: JourneyLens; label: string; tabs: TechSpecsTab[] }[] = [
  { id: 'all', label: 'All Views', tabs: ['safe_zone', 'crypto', 'sdk_code', 'hardware', 'oem', 'portal', 'pitch', 'timeline'] },
  { id: 'venues', label: 'Venues & Business', tabs: ['safe_zone', 'timeline', 'pitch'] },
  { id: 'protocol', label: 'Protocol & Silicon', tabs: ['crypto', 'hardware', 'sdk_code'] },
  { id: 'oem', label: 'OEM & Investor', tabs: ['oem', 'portal', 'pitch'] },
];

const TAB_ITEMS: {
  id: TechSpecsTab;
  domId: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    id: 'safe_zone',
    domId: 'spec-tab-safe-zone',
    label: 'Safe Zone & Commercial Kit',
    icon: Building2,
    activeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
  {
    id: 'crypto',
    domId: 'spec-tab-crypto',
    label: 'Crypto Vault',
    icon: Key,
    activeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
  {
    id: 'sdk_code',
    domId: 'spec-tab-code',
    label: 'SDK & RFC Code',
    icon: Code,
    activeClass: 'bg-blue-500/15 border-blue-500/40 text-blue-300',
  },
  {
    id: 'hardware',
    domId: 'spec-tab-hardware',
    label: 'RF & Hardware Lab',
    icon: Activity,
    activeClass: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300',
  },
  {
    id: 'oem',
    domId: 'spec-tab-oem',
    label: 'OEM Compliance',
    icon: Cpu,
    activeClass: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300',
  },
  {
    id: 'portal',
    domId: 'spec-tab-portal',
    label: 'B2B Sandbox',
    icon: Briefcase,
    activeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
  {
    id: 'pitch',
    domId: 'spec-tab-pitch',
    label: 'Pitch & Venture',
    icon: Rocket,
    activeClass: 'bg-purple-500/15 border-purple-500/40 text-purple-300',
  },
  {
    id: 'timeline',
    domId: 'spec-tab-timeline',
    label: 'Open Protocol',
    icon: Layers,
    activeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
];

export default function TechSpecs({
  activeTab: externalActiveTab,
  onTabChange: externalOnTabChange,
  cryptoState,
  vocalAlertsEnabled = true,
  onToggleVocalAlerts,
  onAddLog,
  citizenState,
  onUpdateCitizenState,
  onOpenGlassesDemo: _onOpenGlassesDemo,
  onOpenPassport: _onOpenPassport,
}: TechSpecsProps = {}) {
  const [internalSpecsTab, setInternalSpecsTab] = useState<TechSpecsTab>('safe_zone');
  const [journeyLens, setJourneyLens] = useState<JourneyLens>('all');

  const showSimulatorLab = !!citizenState?.showSimulatorLab;
  const specsTab = externalActiveTab || internalSpecsTab;
  const setSpecsTab = externalOnTabChange || setInternalSpecsTab;

  useEffect(() => {
    if (!showSimulatorLab && SIMULATOR_ONLY_TABS.includes(specsTab)) {
      setSpecsTab('safe_zone');
    }
  }, [showSimulatorLab, specsTab, setSpecsTab]);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      try {
        window.scrollTo(0, 0);
      } catch {
        // Ignore non-browser scroll contexts
      }
    }
  }, [specsTab]);

  const currentLensConfig = JOURNEY_LENSES.find((l) => l.id === journeyLens) || JOURNEY_LENSES[0];
  const visibleTabs = TAB_ITEMS.filter(
    (t) => currentLensConfig.tabs.includes(t.id) && (showSimulatorLab || !SIMULATOR_ONLY_TABS.includes(t.id)),
  );

  const handleSelectLens = (lensId: JourneyLens) => {
    setJourneyLens(lensId);
    const lens = JOURNEY_LENSES.find((l) => l.id === lensId);
    if (lens && !lens.tabs.includes(specsTab)) {
      setSpecsTab(lens.tabs[0]);
    }
  };

  return (
    <div className="space-y-6 text-slate-300">
      {/* Compact Journey Lens & Sub-Tab Switcher */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="uppercase tracking-wider font-bold text-slate-300">
              {showSimulatorLab ? 'Workspace Lens (Simulator Lab Active)' : 'Safe Zone & Cryptographic Tools'}
            </span>
          </div>

          {showSimulatorLab ? (
            <div className="flex flex-wrap items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              {JOURNEY_LENSES.map((lens) => (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => handleSelectLens(lens.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    journeyLens === lens.id
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {lens.label}
                </button>
              ))}
            </div>
          ) : (
            onUpdateCitizenState && (
              <button
                type="button"
                onClick={() => onUpdateCitizenState((prev) => ({ ...prev, showSimulatorLab: true }))}
                className="px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 transition cursor-pointer"
              >
                Enable Simulator Lab →
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap scrollbar-none pt-1 border-t border-slate-900">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const isActive = specsTab === item.id;
            return (
              <button
                key={item.id}
                id={item.domId}
                type="button"
                onClick={() => setSpecsTab(item.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? item.activeClass
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lazy-Loaded Tab Workspace */}
      <Suspense
        fallback={
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-400">
            Loading workspace module...
          </div>
        }
      >
        {specsTab === 'timeline' && <TimelineSpecsTab />}
        {specsTab === 'sdk_code' && <DeveloperCodeTab />}
        {specsTab === 'pitch' && <InvestorPitchTab onAddLog={onAddLog} />}
        {specsTab === 'hardware' && <HardwareRfAudioTab />}
        {specsTab === 'crypto' && (
          <CryptoVaultTab
            cryptoState={cryptoState}
            vocalAlertsEnabled={vocalAlertsEnabled}
            onToggleVocalAlerts={onToggleVocalAlerts}
            citizenState={citizenState}
            onUpdateCitizenState={onUpdateCitizenState}
            onAddLog={onAddLog}
          />
        )}
        {specsTab === 'oem' && <OemComplianceTab cryptoState={cryptoState} />}
        {specsTab === 'portal' && <BigTechPortalTab onAddLog={onAddLog} />}
        {specsTab === 'safe_zone' && (
          <VenueComplianceStudio
            citizenState={citizenState}
            onAddLog={onAddLog}
            onOpenSiliconLab={() => setSpecsTab('crypto')}
          />
        )}
      </Suspense>
    </div>
  );
}
