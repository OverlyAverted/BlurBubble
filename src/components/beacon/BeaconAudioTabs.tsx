import React, { Suspense, lazy } from 'react';
import { CitizenState } from '../../types';

const BeaconTargetedTab = lazy(() => import('./BeaconTargetedTab'));
const BeaconAudioShieldTab = lazy(() => import('./BeaconAudioShieldTab'));
const BeaconAudioScrubTab = lazy(() => import('./BeaconAudioScrubTab'));
const BeaconAudioMapTab = lazy(() => import('./BeaconAudioMapTab'));

export interface AudioTakedownItem {
  id: string;
  platform: string;
  url: string;
  confidenceScore: number;
  status: string;
  timestamp: string;
  matchedSegment: string;
}

interface BeaconAudioTabsProps {
  activeTab: 'targeted' | 'audio_shield' | 'audio_scrub' | 'audio_map';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  audioTakedowns: AudioTakedownItem[];
  setAudioTakedowns: React.Dispatch<React.SetStateAction<AudioTakedownItem[]>>;
  allowedList: any[];
  setAllowedList: React.Dispatch<React.SetStateAction<any[]>>;
  familyMembers: Array<{
    id: string;
    name: string;
    relation: string;
    deviceName: string;
    status: string;
    battery: number;
  }>;
  onAddLog?: (log: any) => void;
  onTriggerAlert?: (title: string, body: string, type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning') => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

const AudioTabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading acoustic engine...</div>
);

export const BeaconAudioTabs: React.FC<BeaconAudioTabsProps> = ({
  activeTab,
  state,
  onChange,
  audioTakedowns,
  setAudioTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
  onAddLog,
  onTriggerAlert,
  playLocalSoundTest,
}) => {
  return (
    <Suspense fallback={<AudioTabFallback />}>
      {activeTab === 'targeted' && (
        <BeaconTargetedTab state={state} onChange={onChange} onAddLog={onAddLog} onTriggerAlert={onTriggerAlert} />
      )}
      {activeTab === 'audio_shield' && (
        <BeaconAudioShieldTab state={state} onChange={onChange} onAddLog={onAddLog} onTriggerAlert={onTriggerAlert} />
      )}
      {activeTab === 'audio_scrub' && (
        <BeaconAudioScrubTab
          state={state}
          audioTakedowns={audioTakedowns}
          setAudioTakedowns={setAudioTakedowns}
          allowedList={allowedList}
          setAllowedList={setAllowedList}
          familyMembers={familyMembers}
          onAddLog={onAddLog}
          onTriggerAlert={onTriggerAlert}
        />
      )}
      {activeTab === 'audio_map' && (
        <BeaconAudioMapTab state={state} playLocalSoundTest={playLocalSoundTest} />
      )}
    </Suspense>
  );
};
