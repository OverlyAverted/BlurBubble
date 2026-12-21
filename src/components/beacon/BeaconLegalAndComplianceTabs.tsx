import React, { Suspense, lazy } from 'react';
import { CitizenState } from '../../types';

const BeaconRetentionTab = lazy(() => import('./BeaconRetentionTab'));
const BeaconLegalTab = lazy(() => import('./BeaconLegalTab'));

interface BeaconLegalAndComplianceTabsProps {
  activeTab: 'retention' | 'legal';
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
}

const LegalTabFallback = () => (
  <div className="p-6 text-center font-mono text-xs text-slate-400">Loading compliance module...</div>
);

export const BeaconLegalAndComplianceTabs: React.FC<BeaconLegalAndComplianceTabsProps> = ({
  activeTab,
  state,
  onChange,
}) => {
  return (
    <Suspense fallback={<LegalTabFallback />}>
      {activeTab === 'retention' && <BeaconRetentionTab state={state} onChange={onChange} />}
      {activeTab === 'legal' && <BeaconLegalTab state={state} />}
    </Suspense>
  );
};
