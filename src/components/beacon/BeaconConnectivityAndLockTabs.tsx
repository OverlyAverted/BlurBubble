import React from 'react';
import { CitizenState, DetectionLog } from '../../types';
import { BeaconBiometricSubTab } from './BeaconBiometricSubTab';
import { BeaconPairingSubTab } from './BeaconPairingSubTab';
import { BeaconWifiSubTab } from './BeaconWifiSubTab';

interface BeaconConnectivityAndLockTabsProps {
  activeTab: 'pairing' | 'wifi' | 'biometric';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onNavigateTab: (tab: 'overview') => void;
  onAddLog?: (log: Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconConnectivityAndLockTabs: React.FC<BeaconConnectivityAndLockTabsProps> = ({
  activeTab,
  state,
  onChange,
  onNavigateTab,
  onAddLog,
  playLocalSoundTest,
}) => {
  if (activeTab === 'pairing') {
    return (
      <BeaconPairingSubTab
        state={state}
        onChange={onChange}
        onNavigateTab={onNavigateTab}
        onAddLog={onAddLog}
        playLocalSoundTest={playLocalSoundTest}
      />
    );
  }

  if (activeTab === 'wifi') {
    return <BeaconWifiSubTab state={state} onChange={onChange} />;
  }

  return <BeaconBiometricSubTab state={state} onChange={onChange} />;
};
