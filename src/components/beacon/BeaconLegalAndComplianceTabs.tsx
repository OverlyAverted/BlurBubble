import React, { Suspense, lazy } from 'react';
import { CitizenState, EscrowKeyHolder } from '../../types';

const BeaconRetentionTab = lazy(() => import('./BeaconRetentionTab'));
const BeaconEscrowTab = lazy(() => import('./BeaconEscrowTab'));
const BeaconLicensingTab = lazy(() => import('./BeaconLicensingTab'));
const BeaconLegalTab = lazy(() => import('./BeaconLegalTab'));

interface BeaconLegalAndComplianceTabsProps {
  activeTab: 'retention' | 'escrow' | 'licensing' | 'legal';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  escrowHolders: EscrowKeyHolder[];
  setEscrowHolders: React.Dispatch<React.SetStateAction<EscrowKeyHolder[]>>;
}

const LegalTabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading compliance module...</div>
);

export const BeaconLegalAndComplianceTabs: React.FC<BeaconLegalAndComplianceTabsProps> = ({
  activeTab,
  state,
  onChange,
  escrowHolders,
  setEscrowHolders,
}) => {
  return (
    <Suspense fallback={<LegalTabFallback />}>
      {activeTab === 'retention' && <BeaconRetentionTab state={state} onChange={onChange} />}
      {activeTab === 'escrow' && (
        <BeaconEscrowTab
          state={state}
          onChange={onChange}
          escrowHolders={escrowHolders}
          setEscrowHolders={setEscrowHolders}
        />
      )}
      {activeTab === 'licensing' && <BeaconLicensingTab state={state} onChange={onChange} />}
      {activeTab === 'legal' && <BeaconLegalTab state={state} />}
    </Suspense>
  );
};
