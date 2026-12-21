import { Plus, Smile, Trash2, Video } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import {
  AVATAR_CHILD_ALT,
  AVATAR_CHILD_GUARD,
  AVATAR_GUARDIAN_FEMALE,
  AVATAR_GUARDIAN_MALE,
} from '../../lib/offlineAvatars';
import { CitizenState, FaceRecord } from '../../types';
import { BeaconFacesShieldGrids } from './BeaconFacesShieldGrids';

interface BeaconFacesTabProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  onNavigateTab: (tab: 'scrub') => void;
  playLocalSoundTest: (soundType: string, volumePercent: number) => void;
}

export const BeaconFacesTab: React.FC<BeaconFacesTabProps> = ({
  state,
  onChange,
  onNavigateTab,
  playLocalSoundTest,
}) => {
  const [newFaceName, setNewFaceName] = useState('');
  const [newFacePhoto, setNewFacePhoto] = useState(AVATAR_GUARDIAN_FEMALE);
  const [calibratingFaceId, setCalibratingFaceId] = useState<string | null>(null);
  const [calibrationProgress, setCalibrationProgress] = useState<number>(0);

  const handleAddFace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaceName.trim()) return;

    const newFace: FaceRecord = {
      id: 'face-' + Date.now(),
      name: newFaceName,
      photoUrl: newFacePhoto,
      isRegistered: true,
      confidenceScore: 0.9 + Math.random() * 0.09,
    };

    onChange({
      ...state,
      registeredFaces: [...state.registeredFaces, newFace],
    });
    setNewFaceName('');
  };

  const handleDeleteFace = (id: string) => {
    onChange({
      ...state,
      registeredFaces: state.registeredFaces.filter((face) => face.id !== id),
    });
  };

  const handleToggleFaceStatus = (id: string) => {
    onChange({
      ...state,
      registeredFaces: state.registeredFaces.map((face) =>
        face.id === id ? { ...face, isRegistered: !face.isRegistered } : face
      ),
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-blue-400 font-semibold text-sm">
          <Smile className="w-4 h-4" />
          Saved Faces list (Faces to Keep Blurred)
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Backup protection. If your smart tags or phone run out of battery or are out of range, nearby smart glasses can still recognize your face and blur it automatically. Photos are saved only on your device and are never sent to any external server.
        </p>
      </div>

      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <div className="space-y-0.5 pr-4">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Smart Glasses Recognition Opt-Out</h4>
          <p className="text-[10px] text-slate-400">
            Instruct nearby smart glasses to automatically recognize and blur your face or your family's faces.
          </p>
        </div>
        <button
          id="face-optout-toggle"
          onClick={() => onChange({ ...state, facialRecognitionOptOut: !state.facialRecognitionOptOut })}
          className={`text-[10px] px-3 py-1.5 rounded-lg font-bold uppercase transition ${
            state.facialRecognitionOptOut
              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
              : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}
        >
          {state.facialRecognitionOptOut ? 'ENABLED (ACTIVE)' : 'DISABLED'}
        </button>
      </div>

      {state.facialRecognitionOptOut && (
        <>
          <form onSubmit={handleAddFace} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add a New Face to Keep Blurred</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Person's Name</label>
                <input
                  id="face-name-input"
                  type="text"
                  placeholder="e.g. Leo (My Child)"
                  value={newFaceName}
                  onChange={(e) => setNewFaceName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-semibold mb-1">Choose Profile Photo</label>
                <select
                  id="face-photo-select"
                  value={newFacePhoto}
                  onChange={(e) => setNewFacePhoto(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500/60"
                >
                  <option value={AVATAR_CHILD_GUARD}>👧 Child Avatar 1</option>
                  <option value={AVATAR_GUARDIAN_MALE}>👨 Male Avatar 1</option>
                  <option value={AVATAR_GUARDIAN_FEMALE}>👩 Female Avatar 1</option>
                  <option value={AVATAR_CHILD_ALT}>👦 Child Avatar 2</option>
                </select>
              </div>
            </div>
            <button
              id="register-face-btn"
              type="submit"
              className="w-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-bold text-xs py-2 rounded-lg flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Face Information
            </button>
          </form>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Saved Faces ({state.registeredFaces.length})
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.registeredFaces.map((face) => (
                <div
                  key={face.id}
                  className={`p-3 border rounded-xl bg-slate-950/40 flex items-center justify-between gap-3 transition ${
                    face.isRegistered ? 'border-slate-800' : 'border-slate-900 opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 shrink-0 rounded-full overflow-hidden border border-slate-700">
                      <img src={face.photoUrl} alt={face.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      {calibratingFaceId === face.id && (
                        <>
                          <div className="absolute inset-0 bg-emerald-500/20 border-2 border-emerald-400 rounded-full animate-pulse" />
                          <div className="absolute left-0 right-0 h-[2px] bg-emerald-300 shadow-[0_0_8px_#10b981] animate-bounce" style={{ top: '40%' }} />
                        </>
                      )}
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                        {face.name}
                        {calibratingFaceId === face.id && (
                          <span className="text-[7px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 py-0.2 rounded font-mono font-bold animate-pulse">
                            CALIBRATING
                          </span>
                        )}
                      </h4>
                      <p className="text-[9px] text-slate-500 font-sans mt-0.5">
                        Match score:{' '}
                        <span className={face.confidenceScore >= 0.95 ? 'text-emerald-400 font-bold' : 'text-slate-400 font-medium'}>
                          {(face.confidenceScore * 100).toFixed(0)}% accuracy
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {face.isRegistered && (
                      <button
                        type="button"
                        id={`calibrate-face-${face.id}`}
                        disabled={calibratingFaceId !== null}
                        onClick={() => {
                          setCalibratingFaceId(face.id);
                          setCalibrationProgress(0);
                          playLocalSoundTest('sonar_chime', 85);

                          const interval = setInterval(() => {
                            setCalibrationProgress((prev) => {
                              if (prev >= 100) {
                                clearInterval(interval);
                                setTimeout(() => {
                                  const updatedFaces = state.registeredFaces.map((f) =>
                                    f.id === face.id ? { ...f, confidenceScore: Math.min(0.99, 0.96 + Math.random() * 0.03) } : f
                                  );
                                  onChange({
                                    ...state,
                                    registeredFaces: updatedFaces,
                                  });
                                  setCalibratingFaceId(null);
                                  playLocalSoundTest('tactical_click', 80);
                                }, 0);
                                return 0;
                              }
                              return prev + 10;
                            });
                          }, 150);
                        }}
                        className={`text-[9px] px-2 py-0.5 rounded font-bold border transition ${
                          calibratingFaceId === face.id
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse font-mono'
                            : 'bg-slate-900 hover:bg-slate-850 text-slate-400 border-slate-800 hover:text-emerald-400 hover:border-emerald-500/30'
                        }`}
                      >
                        {calibratingFaceId === face.id ? `MESH: ${calibrationProgress}%` : 'CALIBRATE'}
                      </button>
                    )}
                    <button
                      id={`toggle-face-${face.id}`}
                      onClick={() => handleToggleFaceStatus(face.id)}
                      className={`text-[9px] px-2 py-0.5 rounded font-bold border transition ${
                        face.isRegistered ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {face.isRegistered ? 'VERIFIED' : 'MUTED'}
                    </button>
                    <button
                      id={`delete-face-${face.id}`}
                      onClick={() => handleDeleteFace(face.id)}
                      className="p-1 text-slate-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <BeaconFacesShieldGrids
            state={state}
            onChange={onChange}
            playLocalSoundTest={playLocalSoundTest}
          />

          <div className="mt-8 pt-6 border-t border-slate-900/60 space-y-4">
            <div className="bg-gradient-to-r from-blue-950/20 to-slate-950/40 border border-blue-900/30 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-blue-400" />
                  Looking for Retroactive Face-Scrubbing?
                </h4>
                <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                  We have promoted the Web Face-Scrubber to its own dedicated Retroactive Scrub dashboard! Complete with DPA/GDPR letter templates, continuous auto-sweeping settings, and individual video-clip progress timelines.
                </p>
              </div>
              <button
                id="faces-to-scrub-shortcut"
                type="button"
                onClick={() => onNavigateTab('scrub')}
                className="bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition shrink-0"
              >
                Open Scrub Dashboard →
              </button>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};

export default BeaconFacesTab;
