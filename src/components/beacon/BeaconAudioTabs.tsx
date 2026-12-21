import React, { Suspense, lazy } from 'react';
import { CitizenState } from '../../types';

const BeaconAudioShieldTab = lazy(() => import('./BeaconAudioShieldTab'));

interface BeaconAudioTabsProps {
  activeTab: 'audio_shield';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
}

const AudioTabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading acoustic engine...</div>
);

export const BeaconAudioTabs: React.FC<BeaconAudioTabsProps> = ({
  activeTab,
  state,
  onChange,
  onAddLog,
  onTriggerAlert,
}) => {
  return (
    <Suspense fallback={<AudioTabFallback />}>
      {activeTab === 'audio_shield' && (
        <BeaconAudioShieldTab state={state} onChange={onChange} onAddLog={onAddLog} onTriggerAlert={onTriggerAlert} />
      )}
    </Suspense>
  );
};
