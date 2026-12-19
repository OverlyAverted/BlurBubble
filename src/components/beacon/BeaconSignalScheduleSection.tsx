import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Baby,
  Beer,
  Briefcase,
  Calendar,
  Car,
  Clock,
  Home,
  Plus,
  School,
  Shield,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CitizenState, PrivacyLevel } from '../../types';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const renderSlotIcon = (iconName: string, className = 'w-4 h-4') => {
  switch (iconName) {
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'beer':
      return <Beer className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'school':
      return <School className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'shield':
      return <Shield className={className} />;
    default:
      return <Clock className={className} />;
  }
};

interface BeaconSignalScheduleSectionProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  simulationMode: 'real' | 'simulated';
  setSimulationMode: React.Dispatch<React.SetStateAction<'real' | 'simulated'>>;
  simulatedTime: string;
  setSimulatedTime: React.Dispatch<React.SetStateAction<string>>;
  simulatedDay: string;
  setSimulatedDay: React.Dispatch<React.SetStateAction<string>>;
  activeScheduledSlotName: string;
}

export const BeaconSignalScheduleSection: React.FC<BeaconSignalScheduleSectionProps> = ({
  state,
  onChange,
  simulationMode,
  setSimulationMode,
  simulatedTime,
  setSimulatedTime,
  simulatedDay,
  setSimulatedDay,
  activeScheduledSlotName,
}) => {
  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotStartTime, setNewSlotStartTime] = useState('09:00');
  const [newSlotEndTime, setNewSlotEndTime] = useState('17:00');
  const [newSlotDays, setNewSlotDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [newSlotBroadcastEnabled, setNewSlotBroadcastEnabled] = useState(true);
  const [newSlotIcon, setNewSlotIcon] = useState<'briefcase' | 'baby' | 'beer' | 'home' | 'school' | 'car' | 'users' | 'shield'>('briefcase');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [newSlotPrivacyLevel, setNewSlotPrivacyLevel] = useState<string>('default');

  const handleAddScheduleSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlotLabel.trim()) return;

    const newSlot = {
      id: 'slot-' + Math.floor(10000 + Math.random() * 90000),
      label: newSlotLabel,
      startTime: newSlotStartTime,
      endTime: newSlotEndTime,
      days: newSlotDays,
      broadcastEnabled: newSlotBroadcastEnabled,
      icon: newSlotIcon,
      isActive: true,
      ...(newSlotPrivacyLevel !== 'default' ? { privacyLevel: newSlotPrivacyLevel as PrivacyLevel } : {}),
    };

    onChange({
      ...state,
      scheduleSlots: [...(state.scheduleSlots || []), newSlot],
    });

    setNewSlotLabel('');
    setNewSlotStartTime('09:00');
    setNewSlotEndTime('17:00');
    setNewSlotDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setNewSlotBroadcastEnabled(true);
    setNewSlotIcon('briefcase');
    setNewSlotPrivacyLevel('default');

    window.dispatchEvent(
      new CustomEvent('trigger-test-alert', {
        detail: {
          title: 'Schedule Rule Created',
          body: `Rule "${newSlot.label}" registered successfully.`,
          type: 'schedule_update',
        },
      })
    );
  };

  const handleDeleteScheduleSlot = (id: string) => {
    onChange({
      ...state,
      scheduleSlots: (state.scheduleSlots || []).filter((s) => s.id !== id),
    });
  };

  const handleToggleScheduleSlotActive = (id: string) => {
    onChange({
      ...state,
      scheduleSlots: (state.scheduleSlots || []).map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)),
    });
  };

  const handleSimulateSlot = (slot: any) => {
    setSimulationMode('simulated');
    setSimulatedDay(slot.days[0] || 'Mon');
    const [sh] = slot.startTime.split(':').map(Number);
    const [eh] = slot.endTime.split(':').map(Number);
    const midHour = sh <= eh ? Math.floor((sh + eh) / 2) : Math.floor((sh + eh + 24) / 2) % 24;
    setSimulatedTime(`${String(midHour).padStart(2, '0')}:00`);
  };

  return (
    <>
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 font-sans">
              <Calendar className="w-4 h-4 text-emerald-400" />
              Autonomous Smart Scheduling Engine
            </h3>
            <p className="text-[11px] text-slate-400 font-sans">
              Automatically toggle broadcasting based on routines or time-of-day.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mr-1">Status:</span>
            <button
              type="button"
              onClick={() => onChange({ ...state, smartSchedulingEnabled: !state.smartSchedulingEnabled })}
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase border tracking-wider transition ${
                state.smartSchedulingEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {state.smartSchedulingEnabled ? 'AUTOMATION ENABLED' : 'DISABLED'}
            </button>
          </div>
        </div>

        {state.smartSchedulingEnabled && (
          <div className="space-y-5">
            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-850/60 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  Time-of-Day Simulator &amp; Router
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSimulationMode('real')}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase transition ${
                      simulationMode === 'real' ? 'bg-blue-500 text-white font-bold' : 'bg-slate-850 text-slate-400 hover:text-white'
                    }`}
                  >
                    Real Clock
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationMode('simulated')}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase transition ${
                      simulationMode === 'simulated' ? 'bg-blue-500 text-white font-bold' : 'bg-slate-850 text-slate-400 hover:text-white'
                    }`}
                  >
                    Simulated Timeline
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {simulationMode === 'simulated' ? (
                  <div className="md:col-span-8 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-semibold">Simulated Time</span>
                      <span className="text-emerald-400 font-bold font-mono">
                        {simulatedTime} ({simulatedDay})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={simulatedDay}
                        onChange={(e) => setSimulatedDay(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      >
                        {DAYS_OF_WEEK.map((d) => (
                          <option key={d} value={d} className="bg-slate-950 text-white">
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="range"
                        min="0"
                        max="1439"
                        value={(() => {
                          const [h, m] = simulatedTime.split(':').map(Number);
                          return h * 60 + m;
                        })()}
                        onChange={(e) => {
                          const totalMin = Number(e.target.value);
                          const h = String(Math.floor(totalMin / 60)).padStart(2, '0');
                          const m = String(totalMin % 60).padStart(2, '0');
                          setSimulatedTime(`${h}:${m}`);
                        }}
                        className="flex-1 accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="md:col-span-8 py-2 text-xs text-slate-400 space-y-1">
                    <div className="flex items-center gap-2 text-white">
                      <Clock className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '30s' }} />
                      <span className="font-bold">Syncing Live Clock...</span>
                    </div>
                    <p className="text-[10px]">System triggers state changes as your device moves across calendar zones automatically.</p>
                  </div>
                )}

                <div className="md:col-span-4 bg-slate-950/60 border border-slate-850 p-2.5 rounded-lg flex flex-col justify-center text-center">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Active Shield Profile</span>
                  <span className="text-xs font-bold text-white mt-1 truncate">{activeScheduledSlotName}</span>
                  <span className={`text-[10px] font-bold font-mono mt-0.5 ${state.isBroadcasting ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {state.isBroadcasting ? 'BROADCASTING ON' : 'BATTERY SAVING (OFF)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Configured Schedule Profiles ({state.scheduleSlots?.length || 0})
                </span>
                <button
                  type="button"
                  id="btn-create-new-schedule"
                  onClick={() => {
                    setNewSlotLabel('');
                    setNewSlotStartTime('09:00');
                    setNewSlotEndTime('17:00');
                    setNewSlotDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
                    setNewSlotBroadcastEnabled(true);
                    setNewSlotIcon('briefcase');
                    setNewSlotPrivacyLevel('default');
                    setIsScheduleModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[10px] uppercase rounded-lg tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/10 active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create New Schedule
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {state.scheduleSlots?.map((slot) => {
                  const isCurrentlyMatching = activeScheduledSlotName === slot.label && state.smartSchedulingEnabled;
                  return (
                    <div
                      key={slot.id}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                        isCurrentlyMatching
                          ? 'border-emerald-500 bg-emerald-950/10 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
                          : 'border-slate-800 bg-slate-950/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${isCurrentlyMatching ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-900 text-slate-400'}`}>
                          {renderSlotIcon(slot.icon, 'w-4 h-4')}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-white truncate">{slot.label}</h4>
                            {isCurrentlyMatching && (
                              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 mt-1">
                            <span className="font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 text-slate-300">
                              {slot.startTime} - {slot.endTime}
                            </span>
                            <span className="text-slate-500">•</span>
                            <span className="text-slate-300 font-semibold">{slot.days.join(', ')}</span>
                            {slot.privacyLevel && (
                              <>
                                <span className="text-slate-500">•</span>
                                <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold">
                                  Privacy Override: {slot.privacyLevel.replace('_', ' ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end border-t sm:border-0 border-slate-900 pt-2.5 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => handleSimulateSlot(slot)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[10px] font-bold uppercase rounded text-slate-300 transition"
                        >
                          Simulate
                        </button>
                        <div
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                            slot.broadcastEnabled
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {slot.broadcastEnabled ? 'Beacon ON' : 'Beacon OFF'}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleScheduleSlotActive(slot.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            slot.isActive ? 'bg-emerald-500' : 'bg-slate-800'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                              slot.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScheduleSlot(slot.id)}
                          className="p-1 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded text-slate-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleAddScheduleSlot} className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-4">
              <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2">
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[10px] font-bold text-white uppercase tracking-wider">Configure New Auto-Rule</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2 md:col-span-1">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Rule Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Commute / Subway"
                    value={newSlotLabel}
                    onChange={(e) => setNewSlotLabel(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Start Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={newSlotStartTime}
                    onChange={(e) => setNewSlotStartTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">End Time (24h)</label>
                  <input
                    type="time"
                    required
                    value={newSlotEndTime}
                    onChange={(e) => setNewSlotEndTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Beacon Action</label>
                  <select
                    value={newSlotBroadcastEnabled ? 'on' : 'off'}
                    onChange={(e) => setNewSlotBroadcastEnabled(e.target.value === 'on')}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                  >
                    <option value="on" className="bg-slate-950 text-white">
                      Beacon ON (Broadcasting)
                    </option>
                    <option value="off" className="bg-slate-950 text-white">
                      Beacon OFF (Battery Saver)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Visual Icon Profile</label>
                  <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 overflow-x-auto">
                    {(['briefcase', 'baby', 'beer', 'home', 'school', 'car', 'users', 'shield'] as const).map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setNewSlotIcon(ic)}
                        className={`p-1 rounded transition shrink-0 ${
                          newSlotIcon === ic ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                        title={ic}
                      >
                        {renderSlotIcon(ic, 'w-3.5 h-3.5')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2 md:col-span-3">
                  <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Select Days</label>
                  <div className="flex flex-wrap gap-1">
                    {DAYS_OF_WEEK.map((day) => {
                      const isSelected = newSlotDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() =>
                            setNewSlotDays(isSelected ? newSlotDays.filter((d) => d !== day) : [...newSlotDays, day])
                          }
                          className={`flex-1 py-1 text-[10px] font-bold uppercase rounded border transition ${
                            isSelected
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-1 text-right">
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs uppercase rounded-lg tracking-wider transition shadow-lg shadow-emerald-500/10"
                >
                  Add Custom Schedule Rule
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Create New Schedule Modal */}
      <AnimatePresence>
        {isScheduleModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
            onClick={() => setIsScheduleModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-slate-800 bg-slate-950/50 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Advanced Automation
                  </span>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2 mt-1">
                    <Clock className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Create New Schedule Slot
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white transition text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddScheduleSlot(e);
                  setIsScheduleModalOpen(false);
                }}
                className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
              >
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Schedule Label / Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Morning Commute, Dinner Shield"
                      value={newSlotLabel}
                      onChange={(e) => setNewSlotLabel(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Start Time (24h)</label>
                      <input
                        type="time"
                        required
                        value={newSlotStartTime}
                        onChange={(e) => setNewSlotStartTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">End Time (24h)</label>
                      <input
                        type="time"
                        required
                        value={newSlotEndTime}
                        onChange={(e) => setNewSlotEndTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Broadcast Transmit State</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewSlotBroadcastEnabled(true)}
                        className={`py-2 px-3 rounded-lg border text-center transition font-bold ${
                          newSlotBroadcastEnabled
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                            : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Beacon ON (Broadcasting)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewSlotBroadcastEnabled(false)}
                        className={`py-2 px-3 rounded-lg border text-center transition font-bold ${
                          !newSlotBroadcastEnabled
                            ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                            : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Beacon OFF (Battery Saver)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Privacy Settings Override</label>
                    <select
                      value={newSlotPrivacyLevel}
                      onChange={(e) => setNewSlotPrivacyLevel(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/60 font-sans"
                    >
                      <option value="default">Default Behavior (Inherit Global State)</option>
                      <option value="strict_blur">Strict Blur (Full anonymization)</option>
                      <option value="pixelate">Pixelate (Heavy pixelation)</option>
                      <option value="emoji">Emoji Overlay</option>
                      <option value="black_bar">Black Bar</option>
                      <option value="magic_removal">AI Magic Removal</option>
                      <option value="none">None (Allow filming)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Visual Profile Icon</label>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {(['briefcase', 'baby', 'beer', 'home', 'school', 'car', 'users', 'shield'] as const).map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setNewSlotIcon(ic)}
                          className={`p-2.5 rounded-lg border transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            newSlotIcon === ic
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                              : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white hover:bg-slate-900'
                          }`}
                        >
                          {renderSlotIcon(ic, 'w-4 h-4')}
                          <span className="text-[8px] uppercase tracking-tighter opacity-80 mt-0.5">{ic}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1.5">Specific Broadcast Days</label>
                    <div className="flex flex-wrap gap-1">
                      {DAYS_OF_WEEK.map((day) => {
                        const isSelected = newSlotDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setNewSlotDays(isSelected ? newSlotDays.filter((d) => d !== day) : [...newSlotDays, day])
                            }
                            className={`flex-1 min-w-[40px] py-2 text-[10px] font-bold uppercase rounded-lg border transition cursor-pointer text-center ${
                              isSelected
                                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold'
                                : 'bg-slate-950 border-slate-850 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-end gap-2 bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(false)}
                    className="px-5 py-2 rounded-xl bg-slate-950 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-white transition text-xs font-bold font-mono uppercase tracking-wider cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold transition text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/15"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Schedule Rule
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
