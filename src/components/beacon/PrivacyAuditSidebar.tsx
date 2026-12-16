import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  Clock,
  Download,
  Mail,
  RefreshCw,
  Send,
  Sparkle,
  Sparkles,
  User,
} from 'lucide-react';
import { CitizenState, DetectionLog } from '../../types';

interface PrivacyAuditSidebarProps {
  state: CitizenState;
  onChange: (newState: CitizenState) => void;
  logs: DetectionLog[];
  onClearLogs: () => void;
  onAddLog?: (log: any) => void;
  onExportLogs: (format: 'csv' | 'pdf' | 'json') => void;
}

export const PrivacyAuditSidebar: React.FC<PrivacyAuditSidebarProps> = ({
  state,
  onChange,
  logs,
  onClearLogs,
  onAddLog,
  onExportLogs,
}) => {
  const [tempUsername, setTempUsername] = useState(state.socialProfile?.username || '@your_handle');
  const [tempBio, setTempBio] = useState(state.socialProfile?.bio || "Let's connect in real life!");
  const [tempInterests, setTempInterests] = useState(state.socialProfile?.interests.join(', ') || 'Tech, Art, Design');

  const [logsActiveTab, setLogsActiveTab] = useState<'ledger' | 'email'>('ledger');
  const [emailRecipient, setEmailRecipient] = useState('overly.averted@icloud.com');
  const [emailReportTime, setEmailReportTime] = useState('08:00');
  const [isAutoReportEnabled, setIsAutoReportEnabled] = useState(true);
  const [emailReportType, setEmailReportType] = useState<'standard' | 'forensic'>('standard');
  const [isSendingReportSimulation, setIsSendingReportSimulation] = useState(false);
  const [reportSimulationSuccess, setReportSimulationSuccess] = useState(false);
  const [copiedEmailHtml, setCopiedEmailHtml] = useState(false);
  const [socialCardDismissed, setSocialCardDismissed] = useState(false);

  React.useEffect(() => {
    if (state.privacyLevel !== 'none') {
      setSocialCardDismissed(false);
    }
  }, [state.privacyLevel]);

  const handleProfileSave = () => {
    const interestsArray = tempInterests
      .split(',')
      .map((i) => i.trim())
      .filter((i) => i.length > 0);

    onChange({
      ...state,
      socialProfile: {
        username: tempUsername.startsWith('@') ? tempUsername : `@${tempUsername}`,
        bio: tempBio,
        interests: interestsArray,
        link: 'https://blurbubble.me/discover',
      },
    });
  };

  const generateDailySummaryEmailHtml = (
    recipient: string,
    _reportTime: string,
    reportType: 'standard' | 'forensic'
  ): string => {
    const totalCensors = logs.filter((l) => l.action === 'censored').length;
    const totalDetections = logs.filter((l) => l.action === 'discovered' || l.action === 'erased').length;
    const averageDistance =
      logs.length > 0 ? (logs.reduce((acc, curr) => acc + curr.distance, 0) / logs.length).toFixed(1) : '0.0';

    const latestLogsHtml = logs
      .slice(0, 5)
      .map(
        (log) => `
      <tr style="border-bottom: 1px solid #1e293b;">
        <td style="padding: 10px 8px; font-family: monospace; color: #94a3b8; font-size: 11px;">${log.timestamp}</td>
        <td style="padding: 10px 8px; color: #ffffff; font-size: 12px; font-weight: bold;">${log.deviceModel}</td>
        <td style="padding: 10px 8px; font-size: 11px; font-weight: bold; color: ${log.action === 'censored' ? '#f87171' : '#34d399'}">${log.action.toUpperCase()}</td>
        <td style="padding: 10px 8px; color: #cbd5e1; font-size: 12px;">${log.shieldApplied}</td>
        <td style="padding: 10px 8px; font-family: monospace; color: #94a3b8; font-size: 11px; text-align: right;">${log.distance.toFixed(1)}m</td>
      </tr>
    `
      )
      .join('');

    const isForensic = reportType === 'forensic';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>BlurBubble™ Daily Privacy Summary</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f1f5f9;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0b0f19; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #090d16; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4);">
          <tr>
            <td style="background-color: #0f172a; padding: 30px; border-bottom: 2px solid #10b981; text-align: left;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">BLURBUBBLE™ PRIVACY SHIELD</h1>
                    <p style="margin: 4px 0 0 0; color: #10b981; font-size: 11px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase;">DAILY SECURED COMPLIANCE REPORT</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 30px;">
              <p style="margin-top: 0; color: #e2e8f0; font-size: 14px; line-height: 1.6;">
                Hello, <strong>${recipient.split('@')[0]}</strong>. Below is your automated localized daily privacy summary from your active <strong>BlurBubble™ Shield Node</strong>.
              </p>
              <div style="background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 20px; margin: 25px 0;">
                <h3 style="margin-top: 0; margin-bottom: 15px; color: #f8fafc; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #374151; padding-bottom: 8px;">
                  24-Hour Privacy Telemetry
                </h3>
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                  <tr>
                    <td width="33%" align="center" style="padding: 10px 0; border-right: 1px solid #374151;">
                      <div style="font-size: 26px; font-weight: 800; color: #ef4444; margin-bottom: 4px;">${totalCensors}</div>
                      <div style="font-size: 9px; color: #9ca3af; text-transform: uppercase; font-weight: bold;">Active Censors</div>
                    </td>
                    <td width="33%" align="center" style="padding: 10px 0; border-right: 1px solid #374151;">
                      <div style="font-size: 26px; font-weight: 800; color: #10b981; margin-bottom: 4px;">${totalDetections}</div>
                      <div style="font-size: 9px; color: #9ca3af; text-transform: uppercase; font-weight: bold;">Detections</div>
                    </td>
                    <td width="34%" align="center" style="padding: 10px 0;">
                      <div style="font-size: 26px; font-weight: 800; color: #60a5fa; margin-bottom: 4px;">${averageDistance}m</div>
                      <div style="font-size: 9px; color: #9ca3af; text-transform: uppercase; font-weight: bold;">Avg. Distance</div>
                    </td>
                  </tr>
                </table>
              </div>
              ${
                isForensic
                  ? `<div style="border-left: 3px solid #6366f1; background-color: rgba(99, 102, 241, 0.05); padding: 15px; border-radius: 4px; margin-bottom: 25px;">
                <h4 style="margin: 0 0 5px 0; color: #818cf8; font-size: 12px; text-transform: uppercase; font-weight: bold; font-family: monospace;">[FORENSIC ANALYSIS MODE]</h4>
                <p style="margin: 0; color: #cbd5e1; font-size: 12px; line-height: 1.5;">
                  <strong>RF Signal Footprint:</strong> Temporal rotation keys were cycled ${Math.floor(logs.length / 3) + 1} times to prevent longitudinal profiling.
                </p>
              </div>`
                  : ''
              }
              <h3 style="color: #f8fafc; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
                Latest Interceptions
              </h3>
              ${
                logs.length > 0
                  ? `<table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 25px; border-collapse: collapse;">
                <thead>
                  <tr style="border-bottom: 2px solid #334155; text-align: left;">
                    <th style="padding: 8px; color: #94a3b8; font-size: 10px; text-transform: uppercase;">Time</th>
                    <th style="padding: 8px; color: #94a3b8; font-size: 10px; text-transform: uppercase;">Device</th>
                    <th style="padding: 8px; color: #94a3b8; font-size: 10px; text-transform: uppercase;">Action</th>
                    <th style="padding: 8px; color: #94a3b8; font-size: 10px; text-transform: uppercase;">Shielding</th>
                    <th style="padding: 8px; color: #94a3b8; font-size: 10px; text-transform: uppercase; text-align: right;">Distance</th>
                  </tr>
                </thead>
                <tbody>${latestLogsHtml}</tbody>
              </table>`
                  : `<div style="border: 1px dashed #334155; padding: 25px; text-align: center; border-radius: 12px; color: #64748b; font-size: 13px; margin-bottom: 25px;">
                No active threat devices detected or logs generated in the last 24 hours. Safe boundaries maintained!
              </div>`
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  };

  const handleSimulateSendReport = () => {
    setIsSendingReportSimulation(true);
    setReportSimulationSuccess(false);

    setTimeout(() => {
      setIsSendingReportSimulation(false);
      setReportSimulationSuccess(true);

      if (onAddLog) {
        onAddLog({
          deviceModel: 'SYSTEM_REPORT_DAEMON',
          action: 'censored',
          shieldApplied: `DAILY SECURITY REPORT DISPATCHED TO ${emailRecipient}`,
          distance: 0,
          rotatedId: `MSG-${Math.floor(100000 + Math.random() * 900000)}`,
        });
      }

      setTimeout(() => {
        setReportSimulationSuccess(false);
      }, 6000);
    }, 1500);
  };

  const showSocialCard = state.privacyLevel === 'none' && state.isBroadcasting && !socialCardDismissed;

  if (!(state.showAuditLogs || showSocialCard)) {
    return null;
  }

  return (
    <div className="lg:col-span-5 min-w-0 space-y-6">
      <AnimatePresence mode="wait">
        {showSocialCard ? (
          <motion.div
            key="social-card"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-emerald-400">
                <Sparkle className="w-5 h-5 fill-emerald-400 animate-spin" style={{ animationDuration: '10s' }} />
                <h3 className="text-base font-semibold text-white">Opt-In Social Discovery</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSocialCardDismissed(true);
                  if (state.showAuditLogs) {
                    onChange({ ...state, showAuditLogs: false });
                  }
                }}
                className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800 cursor-pointer"
                title="Close Window"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              By disabling privacy shields, your beacon shifts into &ldquo;Social Discovery&rdquo; mode. Nearby AI Glasses wearers will see your virtual AR nameplate, helping you connect.
            </p>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs text-slate-500 uppercase tracking-wider mb-1 font-semibold">
                  Discovery Handle
                </label>
                <input
                  id="social-handle-input"
                  type="text"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 uppercase tracking-wider mb-1 font-semibold">
                  Virtual Bio Nameplate
                </label>
                <textarea
                  id="social-bio-input"
                  rows={2}
                  value={tempBio}
                  onChange={(e) => setTempBio(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 uppercase tracking-wider mb-1 font-semibold">
                  Interests / Tags
                </label>
                <input
                  id="social-tags-input"
                  type="text"
                  value={tempInterests}
                  onChange={(e) => setTempInterests(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60"
                  placeholder="e.g. Design, Tech, Foodie"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">Comma-separated tags</span>
              </div>

              <button
                id="save-profile-btn"
                type="button"
                onClick={handleProfileSave}
                className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs py-2 rounded-lg font-semibold transition"
              >
                Save &amp; Broadcast Profile
              </button>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4.5 space-y-3">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">
                AR HUD Nameplate Preview:
              </span>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white font-mono">{state.socialProfile?.username || '@your_handle'}</h4>
                  <p className="text-xs text-slate-400 mt-0.5 leading-normal">{state.socialProfile?.bio}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {state.socialProfile?.interests.map((interest) => (
                      <span key={interest} className="text-[9px] bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 px-1.5 py-0.5 rounded">
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="logs-card"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md"
          >
            <div className="bg-slate-900 border-b border-slate-850/80 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-rose-500/80 hover:bg-rose-600 transition-colors cursor-pointer"
                    onClick={() => onChange({ ...state, showAuditLogs: false })}
                    title="Close Window"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 tracking-wider font-mono uppercase pl-2">Privacy Audit Log</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {logs.length > 0 && (
                  <button
                    id="clear-logs-btn"
                    type="button"
                    onClick={onClearLogs}
                    className="text-[10px] text-slate-500 hover:text-white uppercase tracking-wider font-bold transition mr-1"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChange({ ...state, showAuditLogs: false })}
                  className="text-slate-400 hover:text-rose-400 transition-colors text-xs font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-800"
                  title="Close Window"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex border-b border-slate-800 bg-slate-950/40">
              <button
                id="logs-ledger-tab-btn"
                type="button"
                onClick={() => setLogsActiveTab('ledger')}
                className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-wider border-b-2 transition-all duration-150 cursor-pointer text-center select-none ${
                  logsActiveTab === 'ledger'
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                Audit Ledger ({logs.length})
              </button>
              <button
                id="logs-email-tab-btn"
                type="button"
                onClick={() => setLogsActiveTab('email')}
                className={`flex-1 py-3 text-[10px] font-mono font-bold uppercase tracking-wider border-b-2 transition-all duration-150 cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                  logsActiveTab === 'email'
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
                }`}
              >
                <Mail className="w-3 h-3" />
                Daily Summary Email
              </button>
            </div>

            <div className="p-5 space-y-4 bg-slate-900/30">
              {logsActiveTab === 'ledger' ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800/40 pb-3">
                    <p className="text-xs text-slate-400 leading-normal max-w-[280px] sm:max-w-xs">
                      Local ledger tracking simulator handshakes and settings events stored in this browser.
                    </p>
                    {logs.length > 0 && (
                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto flex-wrap">
                        <button
                          id="export-csv-btn"
                          type="button"
                          onClick={() => onExportLogs('csv')}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-800 bg-slate-950/80 hover:bg-slate-900 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-sm active:scale-95 select-none whitespace-nowrap"
                        >
                          <Download className="w-3 h-3 text-emerald-400" />
                          <span>Export CSV</span>
                        </button>
                        <button
                          id="export-pdf-btn"
                          type="button"
                          onClick={() => onExportLogs('pdf')}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-800 bg-slate-950/80 hover:bg-slate-900 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-sm active:scale-95 select-none whitespace-nowrap"
                        >
                          <Download className="w-3 h-3 text-emerald-400" />
                          <span>Export PDF</span>
                        </button>
                        <button
                          id="export-json-btn"
                          type="button"
                          onClick={() => onExportLogs('json')}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-800 bg-slate-950/80 hover:bg-slate-900 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/20 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer shadow-sm active:scale-95 select-none whitespace-nowrap"
                        >
                          <Sparkles className="w-3 h-3 text-emerald-400" />
                          <span>Export Signed JSON</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                    {logs.length === 0 ? (
                      <div className="border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 space-y-2">
                        <AlertCircle className="w-6 h-6 mx-auto text-slate-600" />
                        <p className="text-xs">No active handshakes detected yet.</p>
                        <p className="text-[10px] text-slate-600">
                          Toggle glasses mode or wait to observe active simulations.
                        </p>
                      </div>
                    ) : (
                      logs.map((log) => {
                        const isProximityAlert = log.distance < 2;
                        return (
                          <div
                            key={log.id}
                            className={`bg-slate-950/55 rounded-xl p-3 space-y-1.5 text-xs border transition-all ${
                              isProximityAlert
                                ? 'border-red-500/80 bg-red-950/15 shadow-[0_0_10px_rgba(239,68,68,0.15)]'
                                : 'border-slate-800/80'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px]">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-500 font-mono tabular-nums">{log.timestamp}</span>
                                {isProximityAlert && (
                                  <span className="text-[8px] font-mono bg-red-500/10 text-red-400 border border-red-500/20 px-1 py-0.2 rounded uppercase tracking-wider font-extrabold">
                                    PROXIMITY CRITICAL
                                  </span>
                                )}
                              </div>
                              <span
                                className={`px-1.5 py-0.5 rounded-full uppercase font-bold text-[8px] ${
                                  log.action === 'censored'
                                    ? 'bg-red-950/40 text-red-400 border border-red-900/40'
                                    : log.action === 'discovered'
                                      ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/40'
                                      : log.action === 'erased'
                                        ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-500/20'
                                        : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {log.action}
                              </span>
                            </div>
                            <div className="flex justify-between items-center gap-2 text-white font-medium">
                              <span className="min-w-0 truncate">{log.deviceModel}</span>
                              <span className={`font-mono text-[10px] tabular-nums shrink-0 ${isProximityAlert ? 'text-red-400 font-bold' : 'text-slate-400'}`}>
                                {log.distance.toFixed(1)}m away
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-500 pt-1 border-t border-slate-900">
                              <div>
                                <span className="block text-[8px] uppercase tracking-wider text-slate-600">Shield</span>
                                <span className="text-slate-400 font-semibold">{log.shieldApplied}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] uppercase tracking-wider text-slate-600">Verified ID</span>
                                <span className="text-slate-400 font-mono">{log.rotatedId.substring(0, 8)}...</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-4 text-left">
                  <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-300 font-mono uppercase tracking-wider">
                        {isAutoReportEnabled ? 'Daily Digest Draft Ready' : 'Digest Draft Paused'}
                      </span>

                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isAutoReportEnabled}
                          onChange={(e) => setIsAutoReportEnabled(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-slate-950"></div>
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Compiles an offline HTML privacy digest you can copy or preview in your browser (no mail server connected).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1 min-w-0">
                      <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Recipient Address</label>
                      <input
                        type="email"
                        required
                        value={emailRecipient}
                        onChange={(e) => setEmailRecipient(e.target.value)}
                        placeholder="user@example.com"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 transition font-normal"
                      />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Auto-Dispatch Hour</label>
                      <input
                        type="time"
                        required
                        value={emailReportTime}
                        onChange={(e) => setEmailReportTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 transition font-normal"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Telemetry Verbosity</label>
                      <select
                        value={emailReportType}
                        onChange={(e) => setEmailReportType(e.target.value as 'standard' | 'forensic')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 transition"
                      >
                        <option value="standard">Standard Analytics</option>
                        <option value="forensic">Forensic RF-Level</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Next Scheduled Dispatch</span>
                      <span className="text-xs text-slate-300 font-mono font-bold py-1.5 px-1 bg-slate-950 border border-slate-800/80 rounded-lg flex items-center gap-1.5 justify-center">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        {isAutoReportEnabled ? `Today at ${emailReportTime}` : 'Deactivated'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-850 rounded-xl p-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-lg font-extrabold text-red-400 font-mono tabular-nums">
                        {logs.filter((l) => l.action === 'censored').length}
                      </div>
                      <div className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Censors</div>
                    </div>
                    <div className="border-x border-slate-850">
                      <div className="text-lg font-extrabold text-emerald-400 font-mono tabular-nums">
                        {logs.filter((l) => l.action === 'discovered' || l.action === 'erased').length}
                      </div>
                      <div className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Detections</div>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-blue-400 font-mono tabular-nums">
                        {logs.length > 0 ? (logs.reduce((acc, c) => acc + c.distance, 0) / logs.length).toFixed(1) : '0.0'}m
                      </div>
                      <div className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Avg Range</div>
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden text-xs">
                    <div className="bg-slate-900 px-3 py-2 border-b border-slate-800 text-[10px] text-slate-400 font-mono space-y-1">
                      <div>
                        <span className="text-slate-500 font-bold uppercase">To:</span> {emailRecipient}
                      </div>
                      <div>
                        <span className="text-slate-500 font-bold uppercase">Subject:</span> BlurBubble™ Daily Security Audit Compliance Report
                      </div>
                    </div>

                    <div className="p-4 max-h-[160px] overflow-y-auto bg-slate-950 font-sans space-y-3 select-text">
                      <div className="text-[10px] text-emerald-400 font-bold font-mono uppercase border-b border-slate-900 pb-1">
                        BlurBubble™ Privacy Shield Notification
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-normal">
                        Hello, <strong>{emailRecipient.split('@')[0]}</strong>. Below is your localized daily privacy summary from your BlurBubble™ Shield Node.
                      </p>

                      {emailReportType === 'forensic' && (
                        <div className="border border-indigo-500/30 bg-indigo-500/5 p-2 rounded text-[10px] text-indigo-300">
                          <strong>Forensic RF Analysis:</strong> Temporal rotation keys cycled {Math.floor(logs.length / 3) + 1} times.
                        </div>
                      )}

                      <div className="space-y-1.5 font-mono text-[9px] text-slate-400 border-t border-slate-900 pt-2">
                        <div className="grid grid-cols-3 text-slate-500 font-bold uppercase">
                          <span>Incident Time</span>
                          <span>Target Device</span>
                          <span className="text-right">Action</span>
                        </div>
                        {logs.slice(0, 3).map((log, index) => (
                          <div key={index} className="grid grid-cols-3 border-b border-slate-900 pb-1">
                            <span className="text-slate-500">{log.timestamp}</span>
                            <span className="text-slate-300 font-bold truncate">{log.deviceModel}</span>
                            <span className={`text-right font-bold ${log.action === 'censored' ? 'text-red-400' : 'text-emerald-400'}`}>
                              {log.action.toUpperCase()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {reportSimulationSuccess && (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Sample HTML digest drafted for {emailRecipient} and logged locally.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      id="copy-email-html-btn"
                      type="button"
                      onClick={() => {
                        const html = generateDailySummaryEmailHtml(emailRecipient, emailReportTime, emailReportType);
                        navigator.clipboard?.writeText(html);
                        setCopiedEmailHtml(true);
                        setTimeout(() => setCopiedEmailHtml(false), 2000);
                      }}
                      className="flex-1 min-w-[140px] py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copiedEmailHtml ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedEmailHtml ? 'Copied HTML' : 'Copy HTML Payload'}</span>
                    </button>

                    <button
                      id="simulate-send-email-btn"
                      type="button"
                      onClick={handleSimulateSendReport}
                      disabled={isSendingReportSimulation}
                      className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-950 text-slate-950 font-extrabold rounded-xl text-[10px] uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-lg shadow-emerald-500/10 whitespace-nowrap"
                    >
                      {isSendingReportSimulation ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Drafting...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Simulate Send</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
