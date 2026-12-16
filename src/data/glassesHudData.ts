import { Pedestrian, PrivacyLevel } from '../types';

export interface ScannedHardwareDevice {
  id: string;
  name: string;
  mac: string;
  type: 'glasses' | 'smartphone' | 'drone' | 'camera' | 'smart_tv';
  signalStrength: number;
  channel: string;
  complianceStatus: 'unrestricted' | 'handshaking' | 'secured';
  complianceType: PrivacyLevel | 'none';
}

export interface CompatibleQrHardware {
  id: string;
  name: string;
  type: 'glasses' | 'camera' | 'drone';
  mac: string;
  channel: string;
  code: string;
}

export interface SimulatedThreatBlip {
  id: string;
  name: string;
  type: 'glasses' | 'drone' | 'camera';
  x: number;
  y: number;
  distance: number;
  timestamp: string;
  status: 'censored' | 'discovered';
}

export const INITIAL_SCANNED_DEVICES: ScannedHardwareDevice[] = [
  { id: 'dev-1', name: 'Meta Ray-Ban Smart Glasses v2', mac: '00:1A:7D:DA:71:11', type: 'glasses', signalStrength: -48, channel: 'BLE Ch 37', complianceStatus: 'unrestricted', complianceType: 'none' },
  { id: 'dev-2', name: 'Sony Alpha AI Smart Cam (Set A)', mac: 'FC:FB:FB:01:2C:90', type: 'camera', signalStrength: -65, channel: 'Wi-Fi 5GHz (Ch 44)', complianceStatus: 'unrestricted', complianceType: 'none' },
  { id: 'dev-3', name: 'DJI Inspire Privacy-Censor Drone', mac: '24:0A:64:EE:A4:5C', type: 'drone', signalStrength: -78, channel: 'Wi-Fi 2.4GHz (Ch 6)', complianceStatus: 'unrestricted', complianceType: 'none' },
  { id: 'dev-4', name: 'Samsung Smart-Camera QLED', mac: 'E0:F8:47:8E:B3:AA', type: 'smart_tv', signalStrength: -85, channel: 'Wi-Fi 5GHz (Ch 149)', complianceStatus: 'unrestricted', complianceType: 'none' },
  { id: 'dev-5', name: 'Nearby Bystander iPhone 16 Pro', mac: 'F4:F5:D8:33:10:9F', type: 'smartphone', signalStrength: -54, channel: 'BLE Ch 38', complianceStatus: 'unrestricted', complianceType: 'none' },
];

export const COMPATIBLE_QR_HARDWARES: CompatibleQrHardware[] = [
  { id: 'h1', name: 'Meta Ray-Ban Wayfarer v3 (Opt-Out Tag ID: MRB-883)', type: 'glasses', mac: '00:1A:7D:DA:88:C3', channel: 'BLE Ch 39', code: 'BB-MRB-883' },
  { id: 'h2', name: 'Apple Vision Pro Compliance Module (Opt-Out Tag ID: AVP-401)', type: 'glasses', mac: '88:E2:4C:1F:D5:A2', channel: 'BLE Ch 41', code: 'BB-AVP-401' },
  { id: 'h3', name: 'Sony AI Sentinel Cam 4K (Opt-Out Tag ID: SNY-112)', type: 'camera', mac: 'FC:FB:FB:11:22:90', channel: 'Wi-Fi 5GHz (Ch 48)', code: 'BB-SNY-112' },
  { id: 'h4', name: 'Stealth Drone Signal Tag v2 (Opt-Out Tag ID: DRN-502)', type: 'drone', mac: '24:0A:64:EE:50:D2', channel: 'Wi-Fi 2.4GHz (Ch 11)', code: 'BB-DRN-502' },
];

export const INITIAL_SIMULATED_THREATS: SimulatedThreatBlip[] = [
  { id: 't1', name: 'Meta Ray-Ban v2', type: 'glasses', x: 25, y: -20, distance: 5.4, timestamp: '15:42:10', status: 'censored' },
  { id: 't2', name: 'Apple Vision Wear v2', type: 'glasses', x: -45, y: 35, distance: 12.1, timestamp: '15:39:45', status: 'censored' },
  { id: 't3', name: 'SpyCam Spectator v1', type: 'camera', x: 15, y: 40, distance: 8.2, timestamp: '15:15:30', status: 'censored' },
];

export const INITIAL_PEDESTRIANS: Pedestrian[] = [
  {
    id: 'ped-1',
    name: 'Elena Rostova',
    avatarSeed: 'elena',
    isBroadcasting: true,
    privacyLevel: 'strict_blur',
    posX: 15,
    posY: 55,
    speed: 0.12,
    direction: 'right',
    signalStrength: -68,
  },
  {
    id: 'ped-2',
    name: 'Dr. Hiroshi Tanaka',
    avatarSeed: 'hiroshi',
    isBroadcasting: true,
    privacyLevel: 'black_bar',
    posX: 38,
    posY: 52,
    speed: 0.08,
    direction: 'left',
    signalStrength: -54,
  },
  {
    id: 'ped-3',
    name: 'Sarah Jenkins',
    avatarSeed: 'sarah',
    isBroadcasting: true,
    privacyLevel: 'none',
    socialProfile: {
      username: '@sarah_creates',
      bio: 'AR/VR Product Designer. Looking for tech co-founders! 🚀',
      interests: ['AR Tech', 'UX Design', 'Climbing'],
      link: '#',
    },
    posX: 72,
    posY: 58,
    speed: 0.15,
    direction: 'right',
    signalStrength: -42,
  },
  {
    id: 'ped-4',
    name: 'Bystander (Unregistered)',
    avatarSeed: 'unregistered',
    isBroadcasting: false,
    privacyLevel: 'none',
    posX: 88,
    posY: 50,
    speed: 0.09,
    direction: 'left',
    signalStrength: -95,
  },
];
