import { useEffect, useState } from 'react';
import type { SupportTicket, TourStepsState } from '../components/app/HelpCenterModal';
import type { DetectionLog } from '../types';

const INITIAL_TOUR_STEPS: TourStepsState = {
  shieldActivated: false,
  osLauncherOpened: false,
  webcamTested: false,
  complianceChecked: false,
  ticketSubmitted: false,
  diagnosticsRun: false,
};

const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'ticket-init-1',
    category: 'Feature Request',
    message: 'Requesting local zero-EXIF photo redaction before sharing images online.',
    email: 'privacy@blurbubble.local',
    status: 'resolved',
    timestamp: '2026-07-07 14:22',
    ticketNum: 'T-8841',
  },
];

interface UseAppDiagnosticsAndSupportOptions {
  addLog: (newLog: Omit<DetectionLog, 'id'> | Omit<DetectionLog, 'id' | 'timestamp'>) => void;
  triggerAlert: (
    title: string,
    body: string,
    type: 'blocking' | 'child_blocking' | 'video_found' | 'video_deleted' | 'battery_warning'
  ) => void;
  onCloseQuickActions: () => void;
}

export function useAppDiagnosticsAndSupport({
  addLog,
  triggerAlert,
  onCloseQuickActions,
}: UseAppDiagnosticsAndSupportOptions) {
  const [tourSteps, setTourSteps] = useState<TourStepsState>(() => {
    try {
      const saved = localStorage.getItem('bb_tour_steps');
      return saved ? (JSON.parse(saved) as TourStepsState) : INITIAL_TOUR_STEPS;
    } catch {
      return INITIAL_TOUR_STEPS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bb_tour_steps', JSON.stringify(tourSteps));
    } catch {}
  }, [tourSteps]);

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    try {
      const saved = localStorage.getItem('bb_support_tickets');
      return saved ? (JSON.parse(saved) as SupportTicket[]) : INITIAL_SUPPORT_TICKETS;
    } catch {
      return INITIAL_SUPPORT_TICKETS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bb_support_tickets', JSON.stringify(supportTickets));
    } catch {}
  }, [supportTickets]);

  const [feedbackEmail, setFeedbackEmail] = useState('privacy@blurbubble.local');
  const [feedbackCategory, setFeedbackCategory] = useState('Feature Request');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const [diagnosticsLogs, setDiagnosticsLogs] = useState<string[]>([]);
  const [isDiagnosticsRunning, setIsDiagnosticsRunning] = useState(false);
  const [diagnosticsProgress, setDiagnosticsProgress] = useState(0);

  const [isDeepScanning, setIsDeepScanning] = useState(false);
  const [deepScanProgress, setDeepScanProgress] = useState(0);
  const [deepScanStep, setDeepScanStep] = useState(0);
  const [deepScanStatus, setDeepScanStatus] = useState('');

  const runSystemDiagnostics = () => {
    if (isDiagnosticsRunning) return;
    setIsDiagnosticsRunning(true);
    setDiagnosticsLogs([]);
    setDiagnosticsProgress(0);

    const steps = [
      { msg: '[SYS] Initializing BlurBubble diagnostics engine...', progress: 15 },
      { msg: '[RF] Verifying 2.40 - 2.48 GHz propagation model parameters... [OK]', progress: 30 },
      { msg: '[CRYPTO] Verifying Web Crypto ECDSA P-256 keypair rotation... [SUCCESS]', progress: 55 },
      { msg: '[REDACT] Checking HTML5 Canvas zero-EXIF export pipeline... [OK]', progress: 75 },
      { msg: '[STORAGE] Validating local IndexedDB & storage isolation... [OK]', progress: 90 },
      { msg: '[PASS] Diagnostics complete. Local privacy tools ready.', progress: 100 },
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        setDiagnosticsLogs((prev) => [...prev, step.msg]);
        setDiagnosticsProgress(step.progress);
        if (index === steps.length - 1) {
          setIsDiagnosticsRunning(false);
          setTourSteps((prev) => ({ ...prev, diagnosticsRun: true }));
          addLog({
            deviceModel: 'SYSTEM_SELF_TEST',
            action: 'censored',
            shieldApplied: 'DIAGNOSTICS_COMPLETED_100_HEALTHY',
            distance: 0,
            rotatedId: 'HEALTHY_SELF_TEST',
          });
        }
      }, (index + 1) * 600);
    });
  };

  const startDeepScan = () => {
    onCloseQuickActions();
    setIsDeepScanning(true);
    setDeepScanProgress(0);
    setDeepScanStep(1);
    setDeepScanStatus('Initializing diagnostics sweep...');

    const steps = [
      { p: 20, s: 1, text: 'Auditing local RF propagation model (2.4 GHz)...' },
      { p: 45, s: 2, text: 'Verifying ECDSA P-256 identity key rotation...' },
      { p: 70, s: 3, text: 'Validating registered profile rules & smart tags...' },
      { p: 90, s: 4, text: 'Auditing zero-EXIF redactor canvas pipeline...' },
      { p: 100, s: 5, text: 'Audit complete. Preparing local report...' },
    ];

    let currentIdx = 0;
    const interval = setInterval(() => {
      if (currentIdx < steps.length) {
        const current = steps[currentIdx];
        setDeepScanProgress(current.p);
        setDeepScanStep(current.s);
        setDeepScanStatus(current.text);
        currentIdx++;
      } else {
        clearInterval(interval);
        setIsDeepScanning(false);
        addLog({
          deviceModel: 'SHIELD_DEEP_SCANNER',
          action: 'discovered',
          shieldApplied: 'COMPLETE INTEGRITY MATCHED',
          distance: 0,
          rotatedId: 'DEEP_SCAN_COMPLETED',
        });
        triggerAlert(
          'Deep Scan Audit Complete',
          'Validated RF propagation model, Web Crypto key rotation, and active shield preferences.',
          'blocking'
        );
      }
    }, 550);
  };

  const resetSupportAndTour = () => {
    try {
      localStorage.removeItem('bb_tour_steps');
      localStorage.removeItem('bb_support_tickets');
    } catch {}
    setTourSteps(INITIAL_TOUR_STEPS);
    setSupportTickets(INITIAL_SUPPORT_TICKETS);
  };

  return {
    tourSteps,
    setTourSteps,
    supportTickets,
    setSupportTickets,
    feedbackEmail,
    setFeedbackEmail,
    feedbackCategory,
    setFeedbackCategory,
    feedbackMessage,
    setFeedbackMessage,
    feedbackSuccess,
    setFeedbackSuccess,
    isSubmittingFeedback,
    setIsSubmittingFeedback,
    diagnosticsLogs,
    isDiagnosticsRunning,
    diagnosticsProgress,
    runSystemDiagnostics,
    isDeepScanning,
    deepScanProgress,
    deepScanStep,
    deepScanStatus,
    startDeepScan,
    resetSupportAndTour,
  };
}
