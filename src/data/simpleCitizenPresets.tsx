import React from 'react';
import { Coffee, Footprints, Ghost, Home, Train } from 'lucide-react';
import { PrivacyLevel } from '../types';

export interface LifestylePreset {
  id: 'commuter' | 'cafe' | 'street' | 'ghost' | 'home';
  label: string;
  icon: React.ReactNode;
  tagline: string;
  rangeMeters: number;
  privacyLevel: PrivacyLevel;
  ultrasonicMicSaturation: boolean;
  acousticWatermarking: boolean;
  hapticIntensity: 'low' | 'medium' | 'high';
  alertsMuted: boolean;
  badge: string;
}

export type SimpleWidgetKey =
  | 'showSimplePresets'
  | 'showSimpleMasking'
  | 'showSimpleRadius'
  | 'showSimpleEntities'
  | 'showSimpleBackup'
  | 'showSimpleEmergency';

export const PRESETS: LifestylePreset[] = [
  {
    id: 'commuter',
    label: 'Transit / Commute',
    icon: <Train className="w-4 h-4 text-cyan-400" />,
    tagline: 'Subway & bus crowds: Close-range strict face blur & active haptics',
    rangeMeters: 6,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    hapticIntensity: 'high',
    alertsMuted: false,
    badge: 'High Crowd',
  },
  {
    id: 'cafe',
    label: 'Public Cafe & Work',
    icon: <Coffee className="w-4 h-4 text-amber-400" />,
    tagline: 'Coffee shops & coworking: Silent alerts with background removal',
    rangeMeters: 10,
    privacyLevel: 'magic_removal',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    hapticIntensity: 'low',
    alertsMuted: true,
    badge: 'Discreet',
  },
  {
    id: 'street',
    label: 'Street & Park Walk',
    icon: <Footprints className="w-4 h-4 text-emerald-400" />,
    tagline: 'Outdoor spaces: Broad perimeter scan for drones & smart glasses',
    rangeMeters: 20,
    privacyLevel: 'strict_blur',
    ultrasonicMicSaturation: false,
    acousticWatermarking: true,
    hapticIntensity: 'medium',
    alertsMuted: false,
    badge: 'Everyday',
  },
  {
    id: 'ghost',
    label: 'Ghost Stealth Cloak',
    icon: <Ghost className="w-4 h-4 text-rose-400" />,
    tagline: 'High threat / Protests: Full perimeter, mic jamming & randomized IDs',
    rangeMeters: 40,
    privacyLevel: 'magic_removal',
    ultrasonicMicSaturation: true,
    acousticWatermarking: true,
    hapticIntensity: 'high',
    alertsMuted: false,
    badge: 'Max Defense',
  },
  {
    id: 'home',
    label: 'Home Safe Zone',
    icon: <Home className="w-4 h-4 text-blue-400" />,
    tagline: 'Private residence: Battery saver & trusted family whitelist',
    rangeMeters: 3,
    privacyLevel: 'pixelate',
    ultrasonicMicSaturation: false,
    acousticWatermarking: false,
    hapticIntensity: 'low',
    alertsMuted: true,
    badge: 'Safe Zone',
  },
];

export const MASKING_OPTIONS: Array<{
  level: PrivacyLevel;
  title: string;
  desc: string;
  badge: string;
  icon: string;
}> = [
  {
    level: 'strict_blur',
    title: 'Strict Face Blur',
    desc: 'Standard compliant Gaussian blur over face & likeness.',
    badge: 'Recommended',
    icon: '🌫️',
  },
  {
    level: 'magic_removal',
    title: 'Magic Removal',
    desc: 'AI erases you and fills in background scenery.',
    badge: 'Invisible',
    icon: '🪄',
  },
  {
    level: 'pixelate',
    title: 'Pixelate Block',
    desc: 'Retro 8-bit sensor pixelation across body outline.',
    badge: 'Classic',
    icon: '👾',
  },
  {
    level: 'none',
    title: 'Opt-In / Whitelist',
    desc: 'Allows trusted recording for family or registered creators.',
    badge: 'Open',
    icon: '🤝',
  },
];
