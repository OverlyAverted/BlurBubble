import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { playAlertSound } from '../lib/audioAlerts';
import { decodeVerifyParamToEnvelopeJson } from '../lib/qrDeepLink';
import {
  computeRfLinkBudget,
  getObstructionPresetDb,
  inferObstructionPreset,
  type ObstructionPreset,
} from '../lib/rfLinkBudget';
import type { AppView, CitizenState, GlassesTabId, TechTabId } from '../types';

interface UseAppUrlRoutingOptions {
  isBroadcasting: boolean;
  rangeMeters: number;
  setActiveView: Dispatch<SetStateAction<AppView>>;
  setGlassesTab: Dispatch<SetStateAction<GlassesTabId>>;
  setTechTab: Dispatch<SetStateAction<TechTabId>>;
  setCitizenState: Dispatch<SetStateAction<CitizenState>>;
  setNdaAccepted: Dispatch<SetStateAction<boolean>>;
  setPendingVerifyPayload: Dispatch<SetStateAction<string | null>>;
  setIsPassportOpen: Dispatch<SetStateAction<boolean>>;
  setLegalModalTab: Dispatch<SetStateAction<'privacy' | 'terms' | null>>;
}

export function useAppUrlRouting({
  isBroadcasting,
  rangeMeters,
  setActiveView,
  setGlassesTab,
  setTechTab,
  setCitizenState,
  setNdaAccepted,
  setPendingVerifyPayload,
  setIsPassportOpen,
  setLegalModalTab,
}: UseAppUrlRoutingOptions) {
  useEffect(() => {
    const inspectLocation = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const verifyParam = params.get('verify');
        if (verifyParam) {
          const decodedJson = decodeVerifyParamToEnvelopeJson(verifyParam);
          if (decodedJson) {
            setPendingVerifyPayload(decodedJson);
            setIsPassportOpen(true);
            setNdaAccepted(true);
            window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
          }
        }

        const tabParam = params.get('tab');
        if (tabParam === 'safe_zone') {
          setActiveView('tech');
          setTechTab('safe_zone');
          setCitizenState((prev) => ({ ...prev, interfaceMode: 'tactical' }));
          setNdaAccepted(true);
        } else if (tabParam === 'webcam' || tabParam === 'scanner') {
          setActiveView('glasses');
          setGlassesTab(tabParam);
          setNdaAccepted(true);
        }

        const hash = window.location.hash.toLowerCase();
        if (hash === '#privacy') setLegalModalTab('privacy');
        else if (hash === '#terms') setLegalModalTab('terms');
      } catch {}
    };

    inspectLocation();
    window.addEventListener('hashchange', inspectLocation);
    return () => window.removeEventListener('hashchange', inspectLocation);
  }, [
    setActiveView,
    setCitizenState,
    setGlassesTab,
    setIsPassportOpen,
    setLegalModalTab,
    setNdaAccepted,
    setPendingVerifyPayload,
    setTechTab,
  ]);

  const [rfObstructionType, setRfObstructionType] = useState<ObstructionPreset>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_rf_obstruction');
      if (saved === 'los' || saved === 'pocket' || saved === 'drywall' || saved === 'concrete') {
        return saved;
      }
    } catch {}
    return 'pocket';
  });

  const [customObstructionDb, setCustomObstructionDb] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('blurbubble_custom_obs_db');
      if (saved !== null) {
        const val = parseFloat(saved);
        if (!isNaN(val)) return val;
      }
    } catch {}
    return 4.5;
  });

  const handleSelectObstructionPreset = (preset: ObstructionPreset) => {
    setRfObstructionType(preset);
    const db = getObstructionPresetDb(preset);
    setCustomObstructionDb(db);
    try {
      localStorage.setItem('blurbubble_rf_obstruction', preset);
      localStorage.setItem('blurbubble_custom_obs_db', db.toString());
    } catch {}
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(15);
    playAlertSound('tactical_click', 50);
  };

  const handleCustomObstructionChange = (val: number) => {
    setCustomObstructionDb(val);
    setRfObstructionType(inferObstructionPreset(val));
    try {
      localStorage.setItem('blurbubble_custom_obs_db', val.toString());
    } catch {}
  };

  const linkBudget = computeRfLinkBudget({
    isBroadcasting,
    rangeMeters: rangeMeters || 12,
    customObstructionDb,
  });

  return {
    rfObstructionType,
    customObstructionDb,
    linkBudget,
    handleSelectObstructionPreset,
    handleCustomObstructionChange,
  };
}
