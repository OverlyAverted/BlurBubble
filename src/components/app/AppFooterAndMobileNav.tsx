import { EyeOff, FileCode, Shield } from 'lucide-react';
import { haptics } from '../../lib/haptics';
import { buildAppShareUrl } from '../../lib/qrDeepLink';
import type { AppView, CitizenTabId, GlassesTabId, TechTabId } from '../../types';

interface AppFooterAndMobileNavProps {
  activeView: AppView;
  disguiseUiActive: boolean;
  shareStatusMessage: string | null;
  setShareStatusMessage: (msg: string | null) => void;
  setLegalModalTab: (tab: 'privacy' | 'terms') => void;
  setIsAppStoreLaunchModalOpen: (open: boolean) => void;
  setActiveView: (view: AppView) => void;
  setCitizenTab: (tab: CitizenTabId) => void;
  setGlassesTab: (tab: GlassesTabId) => void;
  setTechTab: (tab: TechTabId) => void;
}

export function AppFooterAndMobileNav({
  activeView,
  disguiseUiActive,
  shareStatusMessage,
  setShareStatusMessage,
  setLegalModalTab,
  setIsAppStoreLaunchModalOpen,
  setActiveView,
  setCitizenTab,
  setGlassesTab,
  setTechTab,
}: AppFooterAndMobileNavProps) {
  return (
    <>
      <footer className="border-t border-slate-900 pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <p>BlurBubble Opt-Out Shield Protocol (BB-BLE-v1) &middot; Offline-First Zero-PII Architecture</p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setLegalModalTab('privacy')}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModalTab('terms')}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              Terms &amp; Dual License
            </button>
            <button
              type="button"
              onClick={() => setIsAppStoreLaunchModalOpen(true)}
              className="text-slate-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              Launch &amp; PWA Readiness
            </button>
            <button
              type="button"
              onClick={async () => {
                const shareUrl = buildAppShareUrl();
                try {
                  if (navigator.share) {
                    await navigator.share({
                      title: 'BlurBubble Privacy Shield',
                      text: 'Protect your face and space from unauthorized smart-camera recording with BB-BLE-v1.',
                      url: shareUrl,
                    });
                    setShareStatusMessage('Shared BlurBubble link.');
                  } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(shareUrl);
                    setShareStatusMessage('Copied public share link.');
                  }
                } catch {}
                window.setTimeout(() => setShareStatusMessage(null), 2600);
              }}
              className="text-emerald-400 hover:text-emerald-300 underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              {shareStatusMessage || 'Share App Link'}
            </button>
          </div>
          <p className="text-[10px] text-slate-600">
            Community edition licensed under GNU GPLv3 · Commercial Facility &amp; OEM tracks available in Safe-Zone Kit.
          </p>
        </div>
      </footer>

      {!disguiseUiActive && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="mobile-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 border-t border-slate-800/90 backdrop-blur-xl px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-3 gap-1 shadow-[0_-10px_30px_rgba(0,0,0,0.65)]"
        >
          <button
            id="mobile-nav-shield-btn"
            type="button"
            onClick={() => {
              setActiveView('citizen');
              setCitizenTab('overview');
              haptics.trigger('selection');
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              activeView === 'citizen'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span className="truncate max-w-full">Shield</span>
          </button>

          <button
            id="mobile-nav-camera-btn"
            type="button"
            onClick={() => {
              setActiveView('glasses');
              setGlassesTab('webcam');
              haptics.trigger('selection');
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              activeView === 'glasses'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <EyeOff className="w-4 h-4" />
            <span className="truncate max-w-full">Blur Photo</span>
          </button>

          <button
            id="mobile-nav-safezone-btn"
            type="button"
            onClick={() => {
              setActiveView('tech');
              setTechTab('safe_zone');
              haptics.trigger('selection');
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-bold transition-all cursor-pointer ${
              activeView === 'tech'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span className="truncate max-w-full">Safe Zone</span>
          </button>
        </nav>
      )}
    </>
  );
}
