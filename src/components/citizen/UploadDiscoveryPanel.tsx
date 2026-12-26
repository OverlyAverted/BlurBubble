import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Globe,
  Image as ImageIcon,
  Search,
  ShieldAlert,
  Trash2,
  Video,
} from 'lucide-react';
import {
  buildTakedownNotice,
  classifyDHashMatch,
  computeImageFileDHash,
  hammingDistanceHex64,
  type TakedownCase,
  type TakedownCaseStatus,
  type TakedownJurisdiction,
  type UrlInspectionResult,
} from '../../lib/uploadDiscovery';
import { downloadText } from '../../lib/downloadBlob';
import { readLocalJson, writeLocalJson } from '../../lib/persistenceAdapter';
import {
  buildTakedownFollowUpIcs,
  compareDHashSets,
  computeFollowUpDueDate,
  computeVideoMultiFrameDHashes,
} from '../../lib/takedownCalendar';

const TAKEDOWN_STORAGE_KEY = 'bb_discovery_cases_v1';

export function UploadDiscoveryPanel() {
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspectResult, setInspectResult] = useState<UrlInspectionResult | null>(null);

  const [refHash, setRefHash] = useState<string | null>(null);
  const [candHash, setCandHash] = useState<string | null>(null);
  const [refClipHashes, setRefClipHashes] = useState<string[]>([]);
  const [candClipHashes, setCandClipHashes] = useState<string[]>([]);
  const [clipHashing, setClipHashing] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [cases, setCases] = useState<TakedownCase[]>(() =>
    readLocalJson<TakedownCase[]>(TAKEDOWN_STORAGE_KEY, [])
  );
  const [requesterName, setRequesterName] = useState('');
  const [jurisdiction, setJurisdiction] = useState<TakedownJurisdiction>('gdpr_eu');
  const [reason, setReason] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searxQuery, setSearxQuery] = useState('');
  const [searxInstance, setSearxInstance] = useState(() =>
    readLocalJson<string>('bb_searxng_instance_v1', '')
  );
  const [searxBusy, setSearxBusy] = useState(false);
  const [searxError, setSearxError] = useState<string | null>(null);
  const [searxResults, setSearxResults] = useState<
    Array<{ title: string; url: string; snippet: string; engine: string }>
  >([]);

  useEffect(() => {
    writeLocalJson('bb_searxng_instance_v1', searxInstance.trim());
  }, [searxInstance]);

  const handleSearxSearch = async () => {
    const q = searxQuery.trim();
    if (q.length < 2) return;
    setSearxBusy(true);
    setSearxError(null);
    setSearxResults([]);
    try {
      const res = await fetch('/api/discovery/searxng-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          instanceUrl: searxInstance.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setSearxError(data?.error || 'Unable to query SearXNG instance.');
        return;
      }
      setSearxResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setSearxError('Unable to reach SearXNG relay endpoint.');
    } finally {
      setSearxBusy(false);
    }
  };

  useEffect(() => {
    writeLocalJson(TAKEDOWN_STORAGE_KEY, cases);
  }, [cases]);

  useEffect(() => {
    let active = true;
    void fetch('/api/discovery/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.note) {
          setStatusNote(String(data.note));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleInspectUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setInspecting(true);
    setInspectError(null);
    setInspectResult(null);
    try {
      const res = await fetch('/api/discovery/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setInspectError(data?.error || 'Could not inspect URL.');
      } else {
        setInspectResult(data as UrlInspectionResult);
      }
    } catch {
      setInspectError('Unable to reach URL inspection service.');
    } finally {
      setInspecting(false);
    }
  };

  const handleHashFile = async (file: File | undefined, slot: 'ref' | 'cand') => {
    if (!file) return;
    setMatchError(null);
    try {
      const hash = await computeImageFileDHash(file);
      if (slot === 'ref') setRefHash(hash);
      else setCandHash(hash);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Unable to hash image locally.');
    }
  };

  const handleHashVideoFile = async (file: File | undefined, slot: 'ref' | 'cand') => {
    if (!file) return;
    setMatchError(null);
    setClipHashing(true);
    try {
      const hashes = await computeVideoMultiFrameDHashes(file, 5);
      if (slot === 'ref') {
        setRefClipHashes(hashes);
        setRefHash(hashes[0] ?? null);
      } else {
        setCandClipHashes(hashes);
        setCandHash(hashes[0] ?? null);
      }
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Unable to sample frames from local video.');
    } finally {
      setClipHashing(false);
    }
  };

  const multiFrameOutcome =
    refClipHashes.length > 0 || candClipHashes.length > 0
      ? compareDHashSets(
          refClipHashes.length > 0 ? refClipHashes : refHash ? [refHash] : [],
          candClipHashes.length > 0 ? candClipHashes : candHash ? [candHash] : []
        )
      : null;

  const matchOutcome =
    multiFrameOutcome
      ? {
          distance: multiFrameOutcome.bestDistance,
          ...multiFrameOutcome.classification,
          extra: `Best pair across ${multiFrameOutcome.comparedPairs} frame comparisons (avg ${multiFrameOutcome.averageDistance}/64)`,
        }
      : refHash && candHash
        ? {
            distance: hammingDistanceHex64(refHash, candHash),
            ...classifyDHashMatch(hammingDistanceHex64(refHash, candHash)),
            extra: null as string | null,
          }
        : null;

  const handleCreateTakedownCase = () => {
    const targetUrl = inspectResult?.url || urlInput.trim();
    if (!targetUrl) return;
    const platformLabel = inspectResult?.platformLabel || 'Public Host';
    const noticeText = buildTakedownNotice({
      targetUrl,
      platformLabel,
      jurisdiction,
      requesterName,
      reason,
    });
    const next: TakedownCase = {
      id: `td-${Date.now().toString(36)}`,
      targetUrl,
      platformLabel,
      jurisdiction,
      status: 'draft',
      reason: reason.trim() || 'Recorded without consent.',
      noticeText,
      createdAt: new Date().toISOString(),
    };
    setCases((prev) => [next, ...prev].slice(0, 50));
    setReason('');
  };

  const handleCopyNotice = async (item: TakedownCase) => {
    try {
      await navigator.clipboard.writeText(item.noticeText);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const cycleCaseStatus = (id: string, nextStatus: TakedownCaseStatus) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (nextStatus === 'sent' && !c.sentAt) {
          const sentAt = new Date().toISOString();
          return {
            ...c,
            status: nextStatus,
            sentAt,
            followUpDueAt: computeFollowUpDueDate(sentAt, c.jurisdiction),
          };
        }
        return { ...c, status: nextStatus };
      })
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Honest Public Discovery Scope */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Globe className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">
              Public Upload Discovery &amp; Takedown Manager
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {statusNote ||
                'Inspect public URLs safely, compare frames locally with perceptual hashing (no facial uploads), and draft ready-to-send takedown notices. Closed social platforms forbid automated scraping, so we surface their official privacy reporting links instead.'}
            </p>
          </div>
        </div>

        {/* Public URL Inspector */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            id="discovery-url-input"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/public-clip or social post URL"
            className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            id="btn-inspect-discovery-url"
            disabled={inspecting || !urlInput.trim()}
            onClick={handleInspectUrl}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <FileSearch className="w-3.5 h-3.5" />
            <span>{inspecting ? 'Checking...' : 'Inspect URL'}</span>
          </button>
        </div>

        {inspectError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{inspectError}</span>
          </div>
        )}

        {inspectResult && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-700 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-white">{inspectResult.platformLabel}</span>
              <span className="font-mono text-[10px] text-slate-400">
                {inspectResult.sourceType === 'walled_garden_manual'
                  ? 'Official Form Required'
                  : `HTTP ${inspectResult.httpStatus ?? '—'}`}
              </span>
            </div>
            {inspectResult.title && (
              <div className="text-slate-200 font-medium">{inspectResult.title}</div>
            )}
            <p className="text-slate-400">{inspectResult.message}</p>
            {inspectResult.officialReportUrl && (
              <a
                href={inspectResult.officialReportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-bold"
              >
                <span>Open Official Privacy Form</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Optional Self-Hosted SearXNG Open Meta-Search */}
        <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
          <div className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>Optional Self-Hosted SearXNG Search (Open Source, No API Key)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              id="discovery-searx-instance"
              type="url"
              value={searxInstance}
              onChange={(e) => setSearxInstance(e.target.value)}
              placeholder="https://search.example.org (optional if server configured)"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <input
              id="discovery-searx-query"
              type="text"
              value={searxQuery}
              onChange={(e) => setSearxQuery(e.target.value)}
              placeholder="Search public mentions..."
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              id="btn-searx-search"
              disabled={searxBusy || searxQuery.trim().length < 2}
              onClick={handleSearxSearch}
              className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-500/40 text-cyan-200 text-xs font-bold cursor-pointer"
            >
              {searxBusy ? 'Searching...' : 'Search'}
            </button>
          </div>
          {searxError && <div className="text-[11px] text-rose-300">{searxError}</div>}
          {searxResults.length > 0 && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {searxResults.map((item) => (
                <div
                  key={item.url}
                  className="rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 flex items-start justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-white truncate">{item.title}</div>
                    <div className="font-mono text-[10px] text-cyan-300 truncate">{item.url}</div>
                    {item.snippet && <p className="text-slate-400 line-clamp-2">{item.snippet}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setUrlInput(item.url)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 shrink-0 cursor-pointer"
                  >
                    Use URL
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* On-Device Perceptual Frame Matcher */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-cyan-400" />
            <span>On-Device Visual Frame Matcher (64-bit dHash)</span>
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare a reference screenshot against a suspected clip thumbnail strictly inside your browser—zero images leave your device.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/50 bg-slate-900/50 p-3 text-xs cursor-pointer space-y-1">
            <span className="font-bold text-white block">1. Reference Frame</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handleHashFile(e.target.files?.[0], 'ref')}
            />
            <span className="text-[11px] font-mono text-emerald-400 block">
              {refHash ? `dHash: ${refHash}` : 'Choose local image...'}
            </span>
          </label>
          <label className="rounded-xl border border-dashed border-slate-700 hover:border-cyan-500/50 bg-slate-900/50 p-3 text-xs cursor-pointer space-y-1">
            <span className="font-bold text-white block">2. Candidate Upload Frame</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handleHashFile(e.target.files?.[0], 'cand')}
            />
            <span className="text-[11px] font-mono text-cyan-300 block">
              {candHash ? `dHash: ${candHash}` : 'Choose local image...'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/50 bg-slate-900/50 p-3 text-xs cursor-pointer space-y-1">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-emerald-400" />
              <span>Reference Video Clip (5 frames)</span>
            </span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => void handleHashVideoFile(e.target.files?.[0], 'ref')}
            />
            <span className="text-[11px] font-mono text-emerald-400 block">
              {clipHashing ? 'Sampling locally...' : refClipHashes.length > 0 ? `${refClipHashes.length} frame hashes ready` : 'Optional local clip...'}
            </span>
          </label>
          <label className="rounded-xl border border-dashed border-slate-700 hover:border-cyan-500/50 bg-slate-900/50 p-3 text-xs cursor-pointer space-y-1">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-cyan-400" />
              <span>Candidate Video Clip (5 frames)</span>
            </span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => void handleHashVideoFile(e.target.files?.[0], 'cand')}
            />
            <span className="text-[11px] font-mono text-cyan-300 block">
              {clipHashing ? 'Sampling locally...' : candClipHashes.length > 0 ? `${candClipHashes.length} frame hashes ready` : 'Optional local clip...'}
            </span>
          </label>
        </div>

        {matchError && <div className="text-xs text-rose-300">{matchError}</div>}

        {matchOutcome && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-700 p-3 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-white">{matchOutcome.label}</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {matchOutcome.similarityPercent}% similarity (Hamming distance {matchOutcome.distance}/64)
              </span>
            </div>
            {matchOutcome.extra && <div className="text-[11px] text-slate-400">{matchOutcome.extra}</div>}
          </div>
        )}
      </div>

      {/* Takedown Packet Generator & Case Tracker */}
      <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          <span>Takedown Notice Drafts &amp; Tracking</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            placeholder="Your name (optional — stays local in notice draft)"
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
          />
          <select
            aria-label="Legal Jurisdiction"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value as TakedownJurisdiction)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="gdpr_eu">EU GDPR (Art. 17 / 21)</option>
            <option value="uk_osa">UK GDPR / Privacy Standards</option>
            <option value="bipa_us">US BIPA / State Likeness</option>
            <option value="platform_privacy">Platform Privacy Policy</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief note (e.g. filmed on street while wearing active opt-out tag)"
            className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-600"
          />
          <button
            type="button"
            id="btn-create-takedown-case"
            disabled={!urlInput.trim() && !inspectResult?.url}
            onClick={handleCreateTakedownCase}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
          >
            Draft Takedown Notice
          </button>
        </div>

        {cases.length > 0 && (
          <div className="space-y-2">
            {cases.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-900/60 border border-slate-800 p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.platformLabel}</div>
                    <div className="text-[11px] font-mono text-slate-400 truncate max-w-md">
                      {item.targetUrl}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      aria-label="Case status"
                      value={item.status}
                      onChange={(e) => cycleCaseStatus(item.id, e.target.value as TakedownCaseStatus)}
                      className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[10px] font-mono text-emerald-300"
                    >
                      <option value="draft">Draft</option>
                      <option value="sent">Sent</option>
                      <option value="follow_up_due">Follow-Up Due</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        downloadText(
                          buildTakedownFollowUpIcs(item),
                          `blurbubble-followup-${item.id}.ics`,
                          'text/calendar;charset=utf-8'
                        )
                      }
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 cursor-pointer"
                      aria-label="Download .ics follow-up reminder"
                      title="Download calendar reminder (.ics)"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyNotice(item)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      aria-label="Copy takedown notice"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadText(
                          item.noticeText,
                          `takedown-${item.id}.txt`,
                          'text/plain;charset=utf-8'
                        )
                      }
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      aria-label="Download takedown notice"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCases((prev) => prev.filter((c) => c.id !== item.id))}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                      aria-label="Delete takedown case"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
