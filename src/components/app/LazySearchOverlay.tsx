import React, { useMemo } from 'react';
import { GlobalSearchModal } from '../GlobalSearchModal';
import { buildSearchItems } from '../../data/appNavigation';
import type { CitizenState } from '../../types';
import { useI18n } from '../../lib/i18n';

interface LazySearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  showSimulatorLab?: boolean;
  alertsMuted: boolean;
  vocalAlertsEnabled: boolean;
  setActiveView: (v: 'citizen' | 'glasses' | 'tech') => void;
  setCitizenTab: (tab: any) => void;
  setGlassesTab: (tab: any) => void;
  setTechTab: (tab: any) => void;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  setIsPassportOpen: (open: boolean) => void;
  setIsViewSelectorOpen?: (open: boolean) => void;
  setIsCustomizerExpanded: (open: boolean) => void;
  setAlertsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  setVocalAlertsEnabled: (v: boolean) => void;
  setShowHelpCenter: (open: boolean) => void;
  setIsVoiceCommandModalOpen: (open: boolean) => void;
  onVoiceEmergency: () => void;
  onVoiceSilence: () => void;
}

export default function LazySearchOverlay({
  isOpen,
  onClose,
  showSimulatorLab,
  alertsMuted,
  vocalAlertsEnabled,
  setActiveView,
  setCitizenTab,
  setGlassesTab,
  setTechTab,
  setCitizenState,
  setIsPassportOpen,
  setIsViewSelectorOpen,
  setIsCustomizerExpanded,
  setAlertsMuted,
  setVocalAlertsEnabled,
  setShowHelpCenter,
  setIsVoiceCommandModalOpen,
  onVoiceEmergency,
  onVoiceSilence,
}: LazySearchOverlayProps) {
  const { setLanguage } = useI18n();

  const items = useMemo(
    () =>
      buildSearchItems({
        showSimulatorLab,
        alertsMuted,
        vocalAlertsEnabled,
        setActiveView,
        setCitizenTab,
        setGlassesTab,
        setTechTab,
        setCitizenState,
        setIsPassportOpen,
        setIsViewSelectorOpen,
        setIsCustomizerExpanded,
        setLanguage,
        setAlertsMuted,
        setVocalAlertsEnabled,
        setShowHelpCenter,
        setIsVoiceCommandModalOpen,
        onVoiceEmergency,
        onVoiceSilence,
      }),
    [
      showSimulatorLab,
      alertsMuted,
      vocalAlertsEnabled,
      setActiveView,
      setCitizenTab,
      setGlassesTab,
      setTechTab,
      setCitizenState,
      setIsPassportOpen,
      setIsViewSelectorOpen,
      setIsCustomizerExpanded,
      setLanguage,
      setAlertsMuted,
      setVocalAlertsEnabled,
      setShowHelpCenter,
      setIsVoiceCommandModalOpen,
      onVoiceEmergency,
      onVoiceSilence,
    ]
  );

  return <GlobalSearchModal isOpen={isOpen} onClose={onClose} items={items} />;
}
