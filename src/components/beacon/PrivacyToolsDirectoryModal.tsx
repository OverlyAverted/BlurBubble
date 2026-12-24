import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, FlaskConical, LayoutGrid, Search, ShieldCheck, X } from 'lucide-react';
import type { PrivacyModuleEntry } from '../../data/privacyBeaconMocks';
import { useModalBehavior } from '../../hooks/useModalBehavior';

interface PrivacyToolsDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  modules: PrivacyModuleEntry[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
}

export const PrivacyToolsDirectoryModal: React.FC<PrivacyToolsDirectoryModalProps> = ({
  isOpen,
  onClose,
  modules,
  activeTab,
  onSelectTab,
}) => {
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [menuActiveCategory, setMenuActiveCategory] = useState<'all' | 'defense' | 'acoustic' | 'rules' | 'hardware'>('all');
  const [menuTierFilter, setMenuTierFilter] = useState<'all' | 'real' | 'simulator'>('all');
  useModalBehavior(isOpen, onClose);

  const realCount = modules.filter((m) => m.tier === 'real').length;
  const simulatorCount = modules.filter((m) => m.tier === 'simulator').length;

  const filteredModules = modules.filter((m) => {
    if (menuActiveCategory !== 'all' && m.category !== menuActiveCategory) return false;
    if (menuTierFilter !== 'all' && m.tier !== menuTierFilter) return false;
    if (!menuSearchQuery.trim()) return true;
    const q = menuSearchQuery.toLowerCase();
    return (
      m.label.toLowerCase().includes(q) ||
      m.desc.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      m.tierLabel.toLowerCase().includes(q)
    );
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Privacy Tools Directory"
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-950 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800/80 bg-slate-900/80 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2 flex-wrap">
                    <span>All Privacy Tools &amp; Navigation</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-mono">
                      {modules.length} Modules
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Browse real browser/crypto tools separately from BB-BLE-v1 protocol simulators.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                title="Close Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search, Tier & Category Filters */}
            <div className="p-4 bg-slate-900/40 border-b border-slate-850 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={menuSearchQuery}
                  onChange={(e) => setMenuSearchQuery(e.target.value)}
                  placeholder="Search tools (e.g., face, audio, radar, passkey, wifi, quiz)..."
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs text-white placeholder-slate-500 outline-none font-sans"
                  autoFocus
                />
                {menuSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setMenuSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Tier Filter Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'all', label: 'All Capability Tiers', count: modules.length, icon: LayoutGrid },
                  { id: 'real', label: 'Real On-Device Hardware & Crypto', count: realCount, icon: ShieldCheck },
                  { id: 'simulator', label: 'Protocol Simulators & Sandbox', count: simulatorCount, icon: FlaskConical },
                ] as const).map((tierOpt) => {
                  const active = menuTierFilter === tierOpt.id;
                  const IconComp = tierOpt.icon;
                  return (
                    <button
                      key={tierOpt.id}
                      type="button"
                      onClick={() => setMenuTierFilter(tierOpt.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? tierOpt.id === 'real'
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : tierOpt.id === 'simulator'
                            ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                            : 'bg-slate-800 border-slate-600 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      <span>{tierOpt.label}</span>
                      <span className="text-[10px] font-mono opacity-75">({tierOpt.count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Category Filter Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'all', label: 'All Categories', count: modules.length },
                  { id: 'defense', label: '🛡️ Personal Visual Shield', count: modules.filter((m) => m.category === 'defense').length },
                  { id: 'acoustic', label: '🎙️ Audio & Acoustic', count: modules.filter((m) => m.category === 'acoustic').length },
                  { id: 'rules', label: '⚖️ Rules & Geofence', count: modules.filter((m) => m.category === 'rules').length },
                  { id: 'hardware', label: '🔌 Hardware & Legal', count: modules.filter((m) => m.category === 'hardware').length },
                ] as const).map((cat) => {
                  const isActive = menuActiveCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMenuActiveCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="ml-1.5 text-[10px] font-mono text-slate-500">({cat.count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid of Tools */}
            <div className="p-4 overflow-y-auto flex-1 max-h-[60vh]">
              {filteredModules.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  No modules matched your search or capability tier filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredModules.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          onClose();
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between group cursor-pointer ${
                          isActive
                            ? 'bg-emerald-950/30 border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30'
                            : 'bg-slate-900/60 border-slate-850 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
                            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                              <span
                                className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                                  item.tier === 'real'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                }`}
                              >
                                {item.tier === 'real' ? 'ON-DEVICE' : 'SIMULATOR'}
                              </span>
                              {item.count !== undefined && (
                                <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                                  {item.count}
                                </span>
                              )}
                              {item.status !== undefined && (
                                <span
                                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                                    item.status === 'ACTIVE' || item.status === 'RADAR' || item.status === 'SCRAMBLING'
                                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              )}
                            </div>
                          </div>
                          <h3 className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors leading-tight">
                            {item.label}
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-normal">{item.desc}</p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-850/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                          <span className="flex items-center gap-1 truncate pr-2">
                            <Cpu className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.tierLabel}</span>
                          </span>
                          <span className="text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0">➔</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3.5 bg-slate-900/80 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono text-[10px]">
                Showing {filteredModules.length} of {modules.length} modules
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold font-mono uppercase cursor-pointer"
              >
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
