import React, { useEffect, useState } from 'react';
import {
  Building2,
  Camera,
  FileCode,
  Lock,
  Moon,
  Radio,
  Search,
  Settings,
  Shield,
  Smartphone,
  Sun,
  User,
  Wifi,
} from 'lucide-react';
import { CitizenState } from '../types';

interface OSHomeLauncherProps {
  citizenState: CitizenState;
  setCitizenState: React.Dispatch<React.SetStateAction<CitizenState>>;
  onLaunchApp: (view: 'citizen' | 'glasses' | 'tech' | 'audit', tab?: string) => void;
  logs: any[];
}

export default function OSHomeLauncher({ citizenState, setCitizenState, onLaunchApp }: OSHomeLauncherProps) {
  const [wallpaper, setWallpaper] = useState<'cyber_grid' | 'neon_flow' | 'stealth_black'>('cyber_grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const apps = [
    { id: 'shield', name: 'Shield Home', icon: Shield, color: 'text-emerald-400 bg-emerald-950/40 border-emerald-500/20', view: 'citizen' as const, tab: 'overview' },
    { id: 'camera', name: 'Blur Photo', icon: Camera, color: 'text-cyan-400 bg-cyan-950/40 border-cyan-500/20', view: 'glasses' as const, tab: 'webcam' },
    { id: 'scanner', name: 'Device Finder', icon: Radio, color: 'text-blue-400 bg-blue-950/40 border-blue-500/20', view: 'glasses' as const, tab: 'scanner' },
    { id: 'safe_zone', name: 'Safe-Zone Kit', icon: Building2, color: 'text-emerald-400 bg-emerald-950/40 border-emerald-500/25', view: 'tech' as const, tab: 'safe_zone' },
    { id: 'faces', name: 'Blur Faces', icon: User, color: 'text-pink-400 bg-pink-950/40 border-pink-500/20', view: 'citizen' as const, tab: 'faces' },
    { id: 'tags', name: 'My Gear', icon: Smartphone, color: 'text-orange-400 bg-orange-950/40 border-orange-500/20', view: 'citizen' as const, tab: 'tags' },
    { id: 'wifi', name: 'WiFi Rules', icon: Wifi, color: 'text-teal-400 bg-teal-950/40 border-teal-500/20', view: 'citizen' as const, tab: 'wifi' },
    { id: 'lock', name: 'App Lock', icon: Lock, color: 'text-rose-400 bg-rose-950/40 border-rose-500/20', view: 'citizen' as const, tab: 'biometric' },
    { id: 'settings', name: 'Alert Sound', icon: Settings, color: 'text-slate-300 bg-slate-800/40 border-slate-700/20', view: 'citizen' as const, tab: 'settings' },
    { id: 'sdk_code', name: 'SDK Code', icon: FileCode, color: 'text-sky-400 bg-sky-950/40 border-sky-500/20', view: 'tech' as const, tab: 'sdk_code' },
  ].filter((a) => !searchQuery || a.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const bgStyle =
    wallpaper === 'cyber_grid'
      ? { backgroundImage: 'radial-gradient(rgba(16, 185, 129, 0.14) 1.5px, transparent 1.5px)', backgroundSize: '24px 24px', backgroundColor: '#020617' }
      : wallpaper === 'neon_flow'
      ? { background: 'linear-gradient(135deg, #090d16 0%, #0d1e25 45%, #170d24 100%)' }
      : { backgroundColor: '#090d16' };

  return (
    <div className="rounded-3xl border border-slate-800 p-6 md:p-8 shadow-2xl min-h-[540px] flex flex-col justify-between gap-6" style={bgStyle}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 font-mono block">
            Stealth Home Launcher
          </span>
          <h2 className="text-3xl font-black text-white font-sans">
            {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </h2>
          <p className="text-xs font-mono text-slate-400">
            {now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-2xl w-fit">
          <span className="text-[10px] font-mono text-slate-400 uppercase">Theme</span>
          {(['cyber_grid', 'neon_flow', 'stealth_black'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWallpaper(w)}
              aria-label={`Set ${w} wallpaper`}
              className={`w-4 h-4 rounded-full border cursor-pointer ${
                w === 'cyber_grid' ? 'bg-emerald-500 border-emerald-300' : w === 'neon_flow' ? 'bg-purple-500 border-purple-300' : 'bg-slate-800 border-slate-600'
              } ${wallpaper === w ? 'scale-125 ring-2 ring-white/30' : 'opacity-60'}`}
            />
          ))}
        </div>
      </div>

      <div className="relative max-w-md w-full">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search quick tools..."
          className="w-full bg-slate-950/85 border border-slate-800 rounded-2xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
        />
      </div>

      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 text-xs">
          <span className="font-mono text-[10px] text-emerald-400 uppercase font-bold">
            {citizenState.isBroadcasting ? 'Shield Active' : 'Shield Standby'} &bull; {citizenState.rangeMeters}m
          </span>
          <div className="text-white font-bold">Stop Recording Broadcast Control</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCitizenState((prev) => ({ ...prev, isBroadcasting: !prev.isBroadcasting }))}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              citizenState.isBroadcasting ? 'bg-rose-950/40 border-rose-500/30 text-rose-300' : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
            }`}
          >
            {citizenState.isBroadcasting ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {citizenState.isBroadcasting ? 'Pause Shield' : 'Activate Shield'}
          </button>
          <button
            type="button"
            onClick={() => onLaunchApp('citizen', 'overview')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Open App
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
        {apps.map((app) => {
          const Icon = app.icon;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => onLaunchApp(app.view, app.tab)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-slate-950/75 border border-slate-800/80 hover:border-emerald-500/40 transition cursor-pointer"
            >
              <div className={`p-3 rounded-xl border ${app.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-slate-200 truncate max-w-full">{app.name}</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setCitizenState((prev) => ({ ...prev, disguiseUiActive: false }))}
          className="px-5 py-2.5 rounded-2xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <Lock className="w-4 h-4" /> Exit Stealth Launcher
        </button>
      </div>
    </div>
  );
}
