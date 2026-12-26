import { useState } from 'react';
import { Bot, CheckCircle2, ShieldAlert, ShieldCheck, ShieldQuestion, Sparkles } from 'lucide-react';
import {
  runPhoneLeakAudit,
  type LeakAuditFinding,
  type LeakAuditReport,
} from '../../lib/phoneLeakAudit';

function statusMeta(status: LeakAuditFinding['status']) {
  switch (status) {
    case 'exposure':
      return { label: 'Active leak', color: 'text-rose-400', Icon: ShieldAlert };
    case 'caution':
      return { label: 'Review', color: 'text-amber-300', Icon: ShieldQuestion };
    case 'protected':
      return { label: 'Protected', color: 'text-emerald-400', Icon: ShieldCheck };
    default:
      return { label: 'Unavailable', color: 'text-slate-400', Icon: CheckCircle2 };
  }
}

export function PhoneLeakAuditPanel() {
  const [report, setReport] = useState<LeakAuditReport | null>(null);
  const [running, setRunning] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleRunAudit = async () => {
    setRunning(true);
    setAiSummary(null);
    setAiError(null);
    try {
      const result = await runPhoneLeakAudit();
      setReport(result);
    } finally {
      setRunning(false);
    }
  };

  const handleExplainWithAi = async () => {
    if (!report) return;
    setAiBusy(true);
    setAiError(null);
    try {
      // Send ONLY anonymized finding titles & statuses (zero canvas hash or GPU serial string)
      const sanitizedFindings = report.findings.map((f) => ({
        title: f.title,
        group: f.group,
        status: f.status,
      }));
      const res = await fetch('/api/gemini/explain-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ findings: sanitizedFindings }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data?.error || 'Could not reach the optional AI explainer.');
        return;
      }
      setAiSummary(data.summary || 'No explanation returned.');
    } catch {
      setAiError('Network error reaching the optional AI endpoint.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <section
      id="phone-leak-audit-panel"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-semibold">Live Browser Probes</span>
            <span aria-hidden="true">·</span>
            <span>On-device only</span>
            <span aria-hidden="true">·</span>
            <span>Zero auto-upload</span>
          </div>
          <h3 className="text-base font-semibold text-white">60-Second Phone &amp; Browser Leak Audit</h3>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Runs genuine browser checks for canvas/GPU fingerprinting, WebRTC LAN IP leaks, Global Privacy Control, permissions, sensors, and on-device WebGPU/WebNN AI readiness.
          </p>
        </div>
        <button
          id="run-phone-leak-audit-btn"
          type="button"
          disabled={running}
          onClick={() => void handleRunAudit()}
          className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{running ? 'Checking...' : report ? 'Re-run Check' : 'Run Check'}</span>
        </button>
      </div>

      {!report ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-800 text-center space-y-2">
          <p className="text-sm text-slate-300">Tap Run Check to test what this device quietly exposes to websites.</p>
          <p className="text-xs text-slate-500">All probes run locally inside your browser in under 2 seconds.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <div className="text-slate-400">Active Leaks</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-rose-400 mt-0.5">
                {report.summary.exposure}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <div className="text-slate-400">Needs Review</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-amber-300 mt-0.5">
                {report.summary.caution}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <div className="text-slate-400">Protected</div>
              <div className="font-mono tabular-nums text-lg font-semibold text-emerald-400 mt-0.5">
                {report.summary.protected}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <div className="text-slate-400">On-Device AI</div>
              <div className="text-sm font-semibold text-white mt-1">
                {report.webGpuReady ? 'WebGPU ready' : report.webNnPresent ? 'WebNN ready' : 'WASM default'}
              </div>
            </div>
          </div>

          <ul className="divide-y divide-slate-900 border border-slate-800/80 rounded-xl bg-slate-900/30 px-3">
            {report.findings.map((finding) => {
              const meta = statusMeta(finding.status);
              const Icon = meta.Icon;
              return (
                <li key={finding.id} className="py-3 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-slate-100">{finding.title}</div>
                    <span className={`inline-flex items-center gap-1 font-semibold ${meta.color}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300">{finding.evidence}</div>
                  <p className="text-slate-400">{finding.whyItMatters}</p>
                  <p className="text-emerald-300/90">Fix: {finding.howToFix}</p>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-900 pt-3">
            <p className="text-xs text-slate-400">
              Optional cloud help sends only finding titles and statuses (zero hashes or GPU strings) with zero server retention.
            </p>
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => void handleExplainWithAi()}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5 text-emerald-400" />
              <span>{aiBusy ? 'Asking AI...' : 'Explain with AI'}</span>
            </button>
          </div>

          {aiError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              {aiError}
            </div>
          )}
          {aiSummary && (
            <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs text-slate-200 whitespace-pre-line leading-relaxed">
              {aiSummary}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
