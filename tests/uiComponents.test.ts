import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import SimpleCitizenShield from '../src/components/SimpleCitizenShield.tsx';
import { CitizenOptionalWidgetsSection } from '../src/components/app/CitizenOptionalWidgetsSection.tsx';
import { BeaconOverviewWidgets } from '../src/components/beacon/BeaconOverviewWidgets.tsx';
import { BeaconExperimentalTab } from '../src/components/beacon/BeaconExperimentalTab.tsx';
import { BeaconRetentionTab } from '../src/components/beacon/BeaconRetentionTab.tsx';
import { BeaconTargetedTab } from '../src/components/beacon/BeaconTargetedTab.tsx';
import { BeaconAudioMapTab } from '../src/components/beacon/BeaconAudioMapTab.tsx';
import { GlassesWebcamInspector } from '../src/components/glasses/GlassesWebcamTab.tsx';
import { GlassesHudNavBar } from '../src/components/glasses/GlassesHudNavBar.tsx';
import { GlassesHudViewportOverlays } from '../src/components/glasses/GlassesHudViewportOverlays.tsx';
import { HelpCenterModal } from '../src/components/app/HelpCenterModal.tsx';
import { I18nProvider, useI18n } from '../src/lib/i18n.tsx';
import { PRESETS } from '../src/data/simpleCitizenPresets.tsx';
import type { CitizenState, DetectionLog } from '../src/types.ts';

function ensureLocalStorageMock(): Map<string, string> {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => {
      store.set(key, String(val));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
  return store;
}

function makeCitizenState(overrides: Partial<CitizenState> = {}): CitizenState {
  return {
    isBroadcasting: true,
    privacyLevel: 'strict_blur',
    rangeMeters: 15,
    anonymousId: 'BB-UI-TEST-8842',
    facialRecognitionOptOut: true,
    dataRetentionPref: 'zero_retention',
    registeredEntities: [
      {
        id: 'ent-1',
        name: 'Backpack Mini Beacon',
        type: 'key_fob',
        isActive: true,
        privacyLevel: 'strict_blur',
        batteryPercent: 86,
      },
    ],
    registeredFaces: [],
    showSignalHistory: true,
    showPrivacyImpactScore: true,
    showBatteryWidget: true,
    showSignalMap: false,
    showSimplePresets: true,
    showSimpleMasking: true,
    showSimpleRadius: true,
    showSimpleEntities: true,
    showSimpleBackup: true,
    showSimpleEmergency: true,
    ...overrides,
  };
}

const SAMPLE_LOGS: DetectionLog[] = [
  {
    id: 'log-1',
    timestamp: '10:15:00',
    deviceModel: 'Ray-Ban Meta Gen 2',
    action: 'censored',
    shieldApplied: 'strict_blur',
    distance: 4.2,
    rotatedId: 'BB-ROT-1001',
  },
];

const noop = () => {};

test('SimpleCitizenShield renders citizen shield status, masking controls, and stays 100% CDN-free', () => {
  ensureLocalStorageMock();
  const html = renderToStaticMarkup(
    React.createElement(SimpleCitizenShield, {
      state: makeCitizenState(),
      onChange: noop,
      onAddLog: noop,
      onTriggerAlert: noop,
      onOpenPassport: noop,
      onOpenWebcam: noop,
      onOpenCommercialKit: noop,
    })
  );

  assert.match(html, /PRIVACY SHIELD ACTIVE|Privacy Shield/i);
  assert.match(html, /1-Click Privacy Presets/);
  assert.match(html, /Blur Photo \/ Camera \(Zero EXIF\)/i);
  assert.doesNotMatch(html, /cdn\.jsdelivr\.net/i);
});

test('CitizenOptionalWidgetsSection hides widgets cleanly when closed in state', () => {
  const openHtml = renderToStaticMarkup(
    React.createElement(CitizenOptionalWidgetsSection, {
      state: makeCitizenState({ showSimplePresets: true, showSimpleMasking: true }),
      onChange: noop,
      onAddLog: noop,
      closeWidget: noop,
      applyPreset: noop,
      handleSetPrivacyLevel: noop,
      handleSetRange: noop,
      handlePairBleBeacon: noop,
      handleTriggerEmergencyCloak: noop,
      blePairingBusy: false,
      bleNotice: null,
      setBleNotice: noop,
      activeEntitiesCount: 1,
      triggerFeedback: noop,
    })
  );

  assert.match(openHtml, /1-Click Privacy Presets/);
  assert.match(openHtml, /Camouflage Masking Style/);

  const closedHtml = renderToStaticMarkup(
    React.createElement(CitizenOptionalWidgetsSection, {
      state: makeCitizenState({
        showSimplePresets: false,
        showSimpleMasking: false,
        showSimpleRadius: false,
        showSimpleEntities: false,
        showSimpleBackup: false,
        showSimpleEmergency: false,
      }),
      onChange: noop,
      onAddLog: noop,
      closeWidget: noop,
      applyPreset: noop,
      handleSetPrivacyLevel: noop,
      handleSetRange: noop,
      handlePairBleBeacon: noop,
      handleTriggerEmergencyCloak: noop,
      blePairingBusy: false,
      bleNotice: null,
      setBleNotice: noop,
      activeEntitiesCount: 1,
      triggerFeedback: noop,
    })
  );

  assert.doesNotMatch(closedHtml, /1-Click Privacy Presets/);
  assert.doesNotMatch(closedHtml, /Camouflage Masking Style/);
  assert.ok(PRESETS.length >= 4);
});

test('BeaconOverviewWidgets renders impact score, signal history, battery monitor, and swipe pagination', () => {
  const html = renderToStaticMarkup(
    React.createElement(BeaconOverviewWidgets, {
      state: makeCitizenState({
        acousticWatermarkingEnabled: true,
        biometricLockEnabled: true,
        dataRetentionPref: 'zero_retention',
      }),
      onChange: noop,
      logs: SAMPLE_LOGS,
      onAddLog: noop,
      enabledWidgetIds: ['privacy-score', 'signal-history', 'battery-status'],
      widgetViewMode: 'swipe',
      activeWidgetIndex: 0,
      setActiveWidgetIndex: noop,
      handleSwipeDragEnd: noop,
    })
  );

  assert.match(html, /Privacy Impact Score/i);
  assert.match(html, /SWIPE CARD OR CLICK DOTS TO NAVIGATE WINDOWS/i);
  assert.match(html, /Switch to Signal History Analytics/i);
});

test('Split beacon sub-tabs (Experimental, Retention, Targeted, AudioMap) render cleanly', () => {
  const state = makeCitizenState();

  const experimentalHtml = renderToStaticMarkup(
    React.createElement(BeaconExperimentalTab, { state, onChange: noop, onAddLog: noop })
  );
  assert.match(experimentalHtml, /Speculative &amp; Experimental Countermeasures Lab/);

  const retentionHtml = renderToStaticMarkup(
    React.createElement(BeaconRetentionTab, { state, onChange: noop })
  );
  assert.match(retentionHtml, /How Long My Data is Kept/);
  assert.match(retentionHtml, /Keep Absolutely No Records/);

  const targetedHtml = renderToStaticMarkup(
    React.createElement(BeaconTargetedTab, { state, onChange: noop, onAddLog: noop, onTriggerAlert: noop })
  );
  assert.match(targetedHtml, /Targeted Acoustic Defenses &amp; Peripheral Console/);

  const audioMapHtml = renderToStaticMarkup(
    React.createElement(BeaconAudioMapTab, { state, playLocalSoundTest: noop })
  );
  assert.match(audioMapHtml, /Acoustic Mapping &amp; Saturation Heatmap/);
});

test('GlassesWebcamInspector and HUD nav/overlays render offline vision copy and coercion shutdown overlays', () => {
  const inspectorHtml = renderToStaticMarkup(
    React.createElement(GlassesWebcamInspector, {
      citizenState: makeCitizenState(),
      handleCaptureRedactedPhoto: noop,
      handleToggleRedactedVideoRecording: noop,
      isRecordingRedactedVideo: false,
      redactedRecordSeconds: 0,
      mediaExportStatus: null,
      aiTrackingActive: true,
      setAiTrackingActive: noop,
      webcamActive: false,
      useEdgeAiModel: true,
      setUseEdgeAiModel: noop,
      edgeAiModelLoading: false,
      edgeAiModelError: null,
      edgeAiModel: true,
      trackingFpsLimit: 'auto',
      setTrackingFpsLimit: noop,
      detectedCameraFps: 60,
      kalmanEnabled: true,
      setKalmanEnabled: noop,
      kalmanQ: 0.08,
      setKalmanQ: noop,
      kalmanR: 1.8,
      setKalmanR: noop,
      kalmanGainDisplay: '0.0426',
      showCensorOverlay: true,
      setShowCensorOverlay: noop,
      showFaceMeshMask: false,
      setShowFaceMeshMask: noop,
      showDiagnostics: false,
      setShowDiagnostics: noop,
      showHolographicAvatar: false,
      setShowHolographicAvatar: noop,
      showTargetTagLabel: false,
      setShowTargetTagLabel: noop,
      lidarModeActive: false,
      setLidarModeActive: noop,
      rfInterference: 0,
      setRfInterference: noop,
      geofenceZone: 'commercial',
      setGeofenceZone: noop,
      showLeftTelemetry: false,
      setShowLeftTelemetry: noop,
      showRightTelemetry: false,
      setShowRightTelemetry: noop,
      showCalibrationRings: false,
      setShowCalibrationRings: noop,
      showStatusBanners: false,
      setShowStatusBanners: noop,
      showGuidanceOverlay: false,
      setShowGuidanceOverlay: noop,
      showCameraErrorAlert: false,
      setShowCameraErrorAlert: noop,
      hideAllOverlays: false,
      setHideAllOverlays: noop,
      aiTrackingMode: 'face',
      setAiTrackingMode: noop,
      aiSwaySpeed: 1,
      setAiSwaySpeed: noop,
      blurPosition: { x: 50, y: 40, scale: 1 },
      calibrationYOffset: 7,
      setCalibrationYOffset: noop,
      calibrationXOffset: 0,
      setCalibrationXOffset: noop,
      onRecenterTracking: noop,
      playHudSound: noop,
      addLog: noop,
    })
  );

  assert.doesNotMatch(inspectorHtml, /cdn\.jsdelivr\.net|BlazeFace/i);
  assert.match(inspectorHtml, /100% offline local vision|100% Offline Local Tracker/i);

  const navHtml = renderToStaticMarkup(
    React.createElement(GlassesHudNavBar, {
      activeTab: 'webcam',
      setActiveTab: noop,
      showOpticsHud: true,
      setShowOpticsHud: noop,
      showSimulatorLab: true,
      recordActive: true,
      setRecordActive: noop,
      glassesTemp: 36.8,
      confirmShutdown: true,
      setConfirmShutdown: noop,
      setHardShutdownInProgress: noop,
      playHudSound: noop,
    })
  );
  assert.match(navHtml, /CONFIRM WIPE/);
  assert.match(navHtml, /AR Optics HUD/);

  const overlayHtml = renderToStaticMarkup(
    React.createElement(GlassesHudViewportOverlays, {
      hardShutdownInProgress: false,
      hardShutdownComplete: true,
      wipingKeys: [],
      setHardShutdownComplete: noop,
      setWipingKeys: noop,
      citizenState: makeCitizenState(),
      onChange: noop,
      addLog: noop,
      showStatusBanners: true,
      hideAllOverlays: false,
      showLeftTelemetry: true,
      showRightTelemetry: true,
      gyroData: { alpha: 0, beta: 0, gamma: 0 },
      accelData: { x: 0, y: 0, z: 0 },
      simulatedTilt: { pitch: 0, roll: 0 },
    })
  );
  assert.match(overlayHtml, /SYSTEM ZEROED/);
  assert.match(overlayHtml, /BLUR_BUBBLE HUD v2\.0/);
});

test('HelpCenterModal renders v2.4 status and Real vs Simulator disclosures, and I18nProvider localizes fr/de', () => {
  const storage = ensureLocalStorageMock();
  const helpHtml = renderToStaticMarkup(
    React.createElement(HelpCenterModal, {
      showHelpCenter: true,
      setShowHelpCenter: noop,
      guideCategory: 'intro',
      setGuideCategory: noop,
      citizenState: makeCitizenState(),
      setCitizenState: noop,
      tourSteps: {
        shieldActivated: true,
        osLauncherOpened: false,
        webcamTested: false,
        complianceChecked: false,
        ticketSubmitted: false,
        diagnosticsRun: false,
      },
      setTourSteps: noop,
      supportTickets: [],
      setSupportTickets: noop,
      feedbackEmail: '',
      setFeedbackEmail: noop,
      feedbackCategory: 'general',
      setFeedbackCategory: noop,
      feedbackMessage: '',
      setFeedbackMessage: noop,
      feedbackSuccess: false,
      setFeedbackSuccess: noop,
      isSubmittingFeedback: false,
      setIsSubmittingFeedback: noop,
      diagnosticsLogs: [],
      isDiagnosticsRunning: false,
      diagnosticsProgress: 0,
      runSystemDiagnostics: noop,
      onSystemFactoryReset: noop,
      onLaunchApp: noop,
      addLog: noop,
      triggerAlert: noop,
    })
  );

  assert.match(helpHtml, /v2\.4 Active/);
  assert.match(helpHtml, /Real Today vs\. Future Protocol Simulator/);

  const TranslatedProbe: React.FC = () => {
    const { language, t } = useI18n();
    return React.createElement(
      'div',
      null,
      `${language}|${t('cat.beacon')}|${t('view.glasses.webcam')}`
    );
  };

  storage.set('blurbubble_language', 'fr');
  const frHtml = renderToStaticMarkup(
    React.createElement(I18nProvider, null, React.createElement(TranslatedProbe))
  );
  assert.match(frHtml, /^<div>fr\|/);

  storage.set('blurbubble_language', 'de');
  const deHtml = renderToStaticMarkup(
    React.createElement(I18nProvider, null, React.createElement(TranslatedProbe))
  );
  assert.match(deHtml, /^<div>de\|Meine Privatsphäre\|Ihre Live-Kamera-Ansicht<\/div>$/);
});
