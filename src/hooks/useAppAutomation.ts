import React, { useEffect, useRef, useState } from 'react';
import { CitizenState, DetectionLog } from '../types';
import { evaluateGeofences } from '../utils/geofence';
import { evaluateActiveScheduleSlot } from '../lib/scheduleRules';
import { haptics } from '../lib/haptics';
import {
  generateECDSAKeyPair,
  deriveKeyFingerprint,
  signCompliancePayload,
  verifyCompliancePayload,
} from '../lib/privacyCrypto';

export interface CryptoRotationState {
  publicKeyBase64: string;
  signatureBase64: string;
  signDurationMs: number;
  verifyDurationMs: number;
  fullFingerprint: string;
  verified: boolean;
  lastRotated: number;
}

interface UseAppAutomationOptions {
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  addLog: (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  speakAlert: (text: string) => void;
}

export function useAppAutomation({
  citizenState,
  setCitizenState,
  addLog,
  triggerAlert,
  speakAlert,
}: UseAppAutomationOptions) {
  const [cryptoState, setCryptoState] = useState<CryptoRotationState | null>(null);
  const lastGpsUpdateRef = useRef<{ lat: number; lng: number; time: number }>({ lat: 0, lng: 0, time: 0 });
  const activeGeoZoneIdRef = useRef<string | null>(null);
  const lastAppliedSlotKeyRef = useRef<string | null>(null);

  // GPS Geofencing Watch
  useEffect(() => {
    if (!citizenState.geofencingEnabled) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const accuracy = Math.round(position.coords.accuracy || 0);
        const altitude =
          typeof position.coords.altitude === 'number' ? Math.round(position.coords.altitude) : undefined;
        const now = Date.now();
        const prevCoords = lastGpsUpdateRef.current;
        const movedEnough = Math.abs(lat - prevCoords.lat) > 0.00015 || Math.abs(lng - prevCoords.lng) > 0.00015;
        const waitedEnough = now - prevCoords.time > 8000;

        const geoEval = evaluateGeofences({ lat, lng }, citizenState.geofenceZones || []);
        const enteredZone = geoEval.insideZone;
        const zoneChanged = (enteredZone?.id || null) !== activeGeoZoneIdRef.current;

        if (!movedEnough && !waitedEnough && !zoneChanged) return;
        lastGpsUpdateRef.current = { lat, lng, time: now };

        if (enteredZone && activeGeoZoneIdRef.current !== enteredZone.id) {
          activeGeoZoneIdRef.current = enteredZone.id;
          const targetLevel = enteredZone.targetPrivacyLevel || 'strict_blur';
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
            privacyLevel: enteredZone.triggerOnEnter ? targetLevel : prev.privacyLevel,
            activeGeofenceTriggered: true,
            activeGeofenceZoneName: enteredZone.name,
          }));
          addLog({
            deviceModel: `GPS_GEOFENCE: ${enteredZone.name}`,
            action: 'censored',
            shieldApplied: `GEOFENCE_ZONE_ENTERED (${targetLevel.toUpperCase()})`,
            distance: geoEval.distanceMeters,
            rotatedId: enteredZone.id,
          });
          triggerAlert(
            'Geofence Shield Engaged',
            `Entered "${enteredZone.name}" (${geoEval.distanceMeters}m from center). Privacy escalated automatically.`,
            'child_blocking'
          );
          haptics.trigger([160, 80, 160]);
        } else if (!enteredZone && activeGeoZoneIdRef.current !== null) {
          const exitedZoneId = activeGeoZoneIdRef.current;
          activeGeoZoneIdRef.current = null;
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
            activeGeofenceTriggered: false,
            activeGeofenceZoneName: undefined,
          }));
          addLog({
            deviceModel: 'GPS_GEOFENCE_WATCH',
            action: 'discovered',
            shieldApplied: 'GEOFENCE_ZONE_EXITED',
            distance: geoEval.distanceMeters,
            rotatedId: exitedZoneId,
          });
        } else {
          setCitizenState((prev) => ({
            ...prev,
            gpsLatitude: lat,
            gpsLongitude: lng,
            gpsAccuracyMeters: accuracy,
            gpsAltitudeMeters: altitude,
            gpsLockState: 'locked',
          }));
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setCitizenState((prev) => (prev.gpsLockState === 'simulated' ? prev : { ...prev, gpsLockState: 'simulated' }));
        }
      },
      { enableHighAccuracy: Boolean(citizenState.gpsHighPrecisionFusion), maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [citizenState.geofencingEnabled, citizenState.geofenceZones, citizenState.gpsHighPrecisionFusion]);

  // ECDSA P-256 Ephemeral Opt-Out Key Rotation
  useEffect(() => {
    let rotationInterval: ReturnType<typeof setInterval> | null = null;
    let isMounted = true;

    const performRotation = async (isFirstTime = false) => {
      try {
        const keyPair = await generateECDSAKeyPair();
        const { fullFingerprint, shortId, spkiBase64 } = await deriveKeyFingerprint(keyPair.publicKey);
        const payload = JSON.stringify({
          protocol: 'RFC-9402',
          scope: 'opt-out',
          timestamp: Date.now(),
          beaconId: shortId,
        });
        const { signatureBase64, durationMs: signDuration } = await signCompliancePayload(keyPair.privateKey, payload);
        const { verified, durationMs: verifyDuration } = await verifyCompliancePayload(
          keyPair.publicKey,
          payload,
          signatureBase64
        );

        if (!isMounted) return;
        setCryptoState({
          publicKeyBase64: spkiBase64,
          signatureBase64,
          signDurationMs: signDuration,
          verifyDurationMs: verifyDuration,
          fullFingerprint,
          verified,
          lastRotated: Date.now(),
        });
        setCitizenState((prev) => (prev.anonymousId !== shortId ? { ...prev, anonymousId: shortId } : prev));
        if (isFirstTime) speakAlert('BlurBubble shield active.');
        else speakAlert('Opt-out key rotated.');

        addLog({
          deviceModel: 'ECDSA P-256 Web Crypto Engine',
          action: 'discovered',
          shieldApplied: 'Opt-Out Signature Verified',
          distance: 0,
          rotatedId: shortId,
        });
      } catch (err) {
        console.error('Failed cryptographic rotation:', err);
      }
    };

    performRotation(true);
    if (citizenState.isBroadcasting) {
      rotationInterval = setInterval(() => performRotation(false), 15000);
    }
    return () => {
      isMounted = false;
      if (rotationInterval) clearInterval(rotationInterval);
    };
  }, [citizenState.isBroadcasting]);

  // WiFi SSID Rule Automation
  useEffect(() => {
    if (!citizenState.wifiRulesEnabled || !citizenState.currentWifiSsid) return;
    const activeRule = citizenState.wifiRules?.find(
      (rule) => rule.ssid === citizenState.currentWifiSsid && rule.isActive
    );
    if (
      activeRule &&
      (citizenState.isBroadcasting !== activeRule.broadcastEnabled ||
        citizenState.privacyLevel !== activeRule.privacyLevel ||
        citizenState.facialRecognitionOptOut !== activeRule.facialRecognitionOptOut)
    ) {
      setCitizenState((prev) => ({
        ...prev,
        isBroadcasting: activeRule.broadcastEnabled,
        privacyLevel: activeRule.privacyLevel,
        facialRecognitionOptOut: activeRule.facialRecognitionOptOut,
      }));
      triggerAlert(
        'WiFi Rule Automation Active',
        `Applied WiFi rule for "${activeRule.ssid}" (${activeRule.label}).`,
        'blocking'
      );
    }
  }, [citizenState.currentWifiSsid, citizenState.wifiRules, citizenState.wifiRulesEnabled]);

  // Smart Scheduling Slot Automation
  useEffect(() => {
    if (!citizenState.smartSchedulingEnabled) {
      lastAppliedSlotKeyRef.current = null;
      return;
    }
    const runScheduleCheck = () => {
      const match = evaluateActiveScheduleSlot(citizenState.scheduleSlots, citizenState.smartSchedulingEnabled);
      if (!match || match.slotKey === lastAppliedSlotKeyRef.current) return;
      lastAppliedSlotKeyRef.current = match.slotKey;
      setCitizenState((prev) =>
        prev.isBroadcasting === match.slot.broadcastEnabled ? prev : { ...prev, isBroadcasting: match.slot.broadcastEnabled }
      );
    };
    runScheduleCheck();
    const timer = window.setInterval(runScheduleCheck, 30_000);
    return () => window.clearInterval(timer);
  }, [citizenState.smartSchedulingEnabled, citizenState.scheduleSlots]);

  return { cryptoState };
}
