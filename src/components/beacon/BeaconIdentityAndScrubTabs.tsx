import React, { Suspense, lazy } from 'react';
import { CitizenState } from '../../types';

const BeaconFacesTab = lazy(() => import('./BeaconFacesTab'));

interface BeaconIdentityAndScrubTabsProps {
  activeTab: 'faces';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onNavigateTab: (tab: any) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

const TabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading privacy module...</div>
);

export const BeaconIdentityAndScrubTabs: React.FC<BeaconIdentityAndScrubTabsProps> = ({
  activeTab,
  state,
  onChange,
  onNavigateTab,
  playLocalSoundTest,
}) => {
  return (
    <Suspense fallback={<TabFallback />}>
      {activeTab === 'faces' && (
        <BeaconFacesTab
          state={state}
          onChange={onChange}
          onNavigateTab={onNavigateTab}
          playLocalSoundTest={playLocalSoundTest}
        />
      )}
    </Suspense>
  );
};
