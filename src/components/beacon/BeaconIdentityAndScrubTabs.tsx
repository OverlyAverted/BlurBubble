import React, { Suspense, lazy } from 'react';
import { CitizenState, WebTakedownRecord } from '../../types';

const BeaconExperimentalTab = lazy(() => import('./BeaconExperimentalTab'));
const BeaconTagsTab = lazy(() => import('./BeaconTagsTab'));
const BeaconFacesTab = lazy(() => import('./BeaconFacesTab'));
const BeaconScrubTab = lazy(() => import('./BeaconScrubTab'));

interface BeaconIdentityAndScrubTabsProps {
  activeTab: 'experimental' | 'tags' | 'faces' | 'scrub';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  takedowns: WebTakedownRecord[];
  setTakedowns: React.Dispatch<React.SetStateAction<WebTakedownRecord[]>>;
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
  onNavigateTab: (tab: any) => void;
  onAddLog?: (log: any) => void;
  onTriggerHelpAlert: (alert: { tagId: string; tagName: string; time: string }) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

const TabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading privacy module...</div>
);

export const BeaconIdentityAndScrubTabs: React.FC<BeaconIdentityAndScrubTabsProps> = ({
  activeTab,
  state,
  onChange,
  takedowns,
  setTakedowns,
  allowedList,
  setAllowedList,
  familyMembers,
  onNavigateTab,
  onAddLog,
  onTriggerHelpAlert,
  playLocalSoundTest,
}) => {
  return (
    <Suspense fallback={<TabFallback />}>
      {activeTab === 'experimental' && (
        <BeaconExperimentalTab state={state} onChange={onChange} onAddLog={onAddLog} />
      )}
      {activeTab === 'tags' && (
        <BeaconTagsTab
          state={state}
          onChange={onChange}
          onNavigateTab={onNavigateTab}
          onAddLog={onAddLog}
          onTriggerHelpAlert={onTriggerHelpAlert}
        />
      )}
      {activeTab === 'faces' && (
        <BeaconFacesTab
          state={state}
          onChange={onChange}
          onNavigateTab={onNavigateTab}
          playLocalSoundTest={playLocalSoundTest}
        />
      )}
      {activeTab === 'scrub' && (
        <BeaconScrubTab
          state={state}
          takedowns={takedowns}
          setTakedowns={setTakedowns}
          allowedList={allowedList}
          setAllowedList={setAllowedList}
          familyMembers={familyMembers}
        />
      )}
    </Suspense>
  );
};
