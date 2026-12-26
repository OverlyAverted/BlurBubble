import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  HIDDEN_SURVEILLANCE_VECTORS,
  SURVEILLANCE_CATEGORIES,
  type SurveillanceCategory,
} from '../../data/hiddenSurveillanceVectors';

export function BlindSpotsFieldGuide() {
  const [category, setCategory] = useState<'all' | SurveillanceCategory>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(HIDDEN_SURVEILLANCE_VECTORS[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HIDDEN_SURVEILLANCE_VECTORS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.howItTracks.toLowerCase().includes(q) ||
        item.mythOrLimit.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <section
      id="blind-spots-field-guide"
      className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="space-y-1 border-b border-slate-900 pb-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="text-emerald-400 font-semibold">Field Guide</span>
          <span aria-hidden="true">·</span>
          <span>2026 Everyday Threats</span>
          <span aria-hidden="true">·</span>
          <span>Plain language</span>
        </div>
        <h3 className="text-base font-semibold text-white">Hidden Surveillance Vectors Most People Miss</h3>
        <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
          From license-plate networks and tire-pressure sensors to Smart TV ACR and AI pendants—what tracks silently today and the practical steps that actually work.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ALPR, TPMS, Smart TV, pendant, C2PA..."
            className="w-full min-h-[42px] sm:min-h-[38px] bg-slate-900/70 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SURVEILLANCE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium border transition cursor-pointer whitespace-nowrap ${
                category === cat.id
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-900 border border-slate-800/80 rounded-xl bg-slate-900/25">
        {filtered.length === 0 ? (
          <p className="p-4 text-xs text-slate-400">No entries match your search filter.</p>
        ) : (
          filtered.map((item) => {
            const expanded = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(expanded ? null : item.id)}
                  className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-900/50 transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {item.visibility} tracking
                      <span aria-hidden="true"> · </span>
                      Reviewed {item.verifiedYear}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      expanded ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="px-4 pb-4 space-y-3 text-xs leading-relaxed">
                    <div>
                      <div className="text-slate-400 font-medium mb-1">How it tracks</div>
                      <p className="text-slate-200">{item.howItTracks}</p>
                    </div>
                    <div>
                      <div className="text-emerald-400 font-medium mb-1">What you can actually do</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {item.whatYouCanDo.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 text-slate-400">
                      <span className="text-amber-300 font-medium">Reality check: </span>
                      {item.mythOrLimit}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
