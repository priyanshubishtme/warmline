import { EmptyArt } from '../../components/Ornaments.jsx';
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, Compass, Inbox, Loader2, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, Chip, ScoreRing, Skeleton } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { distanceLabel, expiryLabel } from '../../lib/format.js';

const TIERS = [
  [90, 'Top pick'],
  [80, 'Strong'],
  [65, 'Good'],
  [0, 'Possible']
];

function tierOf(score) {
  return TIERS.find(([min]) => score >= min)?.[1] || 'Possible';
}

const REASON_TONE = { weather: 'ember', item: 'pine', distance: 'neutral', freshness: 'neutral', expiry: 'ember', open: 'pine' };

function RequestRow({ post, active, onSelect }) {
  return (
    <button
      onClick={() => onSelect(post.id)}
      aria-current={active ? 'true' : undefined}
      className={`relative w-full rounded-[14px] border p-3 text-left transition-colors ${
        active ? 'border-line-strong' : 'border-transparent hover:bg-surface-2/70'
      }`}
    >
      {active ? (
        <motion.span
          layoutId="request-active"
          className="absolute inset-0 rounded-[14px] bg-surface-2"
          transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
        />
      ) : null}
      <span className="relative z-10 block">
      <div className="flex items-start gap-2.5">
        <ItemArt item={post.item} category={post.category} size="thumb" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-[13px] font-semibold">{post.itemLabel}</p>
            <span className="shrink-0 text-[10.5px] text-muted">{expiryLabel(post.expiresInHours)}</span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-muted">{post.description}</p>
          <p className="mt-1 text-[10.5px] text-muted">{post.zoneLabel}</p>
        </div>
      </div>
      </span>
    </button>
  );
}

function MatchRow({ match, index, onClaim }) {
  const { post, score, reasons } = match;
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.28) }}
      className="border-b hairline py-5 sm:px-2"
    >
      <div className="flex gap-3 sm:gap-4">
        <div className="hidden w-8 shrink-0 pt-1 sm:block">
          <span className="font-display text-[26px] leading-none tabular-nums text-line-strong">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <div className="hidden sm:block">
          <ItemArt item={post.item} category={post.category} size="tile" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="font-display text-[20px] leading-tight">{post.itemLabel}</h3>
            <span className="break-all text-[11px] text-muted">
              {post.displayName} · {distanceLabel(post.distanceKm) || post.zoneLabel}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{post.description}</p>
          {post.customLocation && <p className="mt-1 text-xs text-muted">{post.zoneLabel}</p>}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {reasons.map((reason) => (
              <Chip key={`${reason.type}-${reason.text}`} className="max-w-full !whitespace-normal" tone={REASON_TONE[reason.type] || 'neutral'}>
                {reason.text}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-2">
          <ScoreRing score={score} label={`${score} out of 100`} />
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">{tierOf(score)}</span>
          <Button size="sm" disabled={!onClaim} onClick={() => onClaim(post)} className="mt-0.5">
            {onClaim ? 'Claim' : 'Yours'} <ArrowUpRight size={12} />
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

export default function MatchView({ requests, selectedId, onSelect, onClaim, meta, live, mineIds, onPost }) {
  const [state, setState] = useState({ status: 'idle', matches: [], request: null, weather: null, pool: 0, error: null });

  // Nothing selected yet: show the first request's matches without touching the
  // URL, so the single page never jumps on load. The URL only changes when the
  // visitor picks a request, which is what makes a shared link land somewhere.
  const [autoId, setAutoId] = useState(null);
  useEffect(() => {
    if (selectedId) return;
    if (requests.length && !requests.some(r => r.id === autoId)) setAutoId(requests[0].id);
    if (!requests.length && autoId) setAutoId(null);
  }, [requests, selectedId, autoId]);

  const activeId = selectedId || autoId;

  useEffect(() => {
    if (!activeId) return undefined;
    const controller = new AbortController();
    setState(current => ({ ...current, status: current.request?.id === activeId ? 'ready' : 'loading', error: null }));
    api
      .match({ requestId: activeId }, controller.signal)
      .then((data) =>
        setState({
          status: 'ready',
          matches: data.matches,
          request: data.request,
          weather: data.weather,
          pool: data.candidatePool,
          error: null
        })
      )
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setState({ status: 'error', matches: [], request: null, weather: null, pool: 0, error: error.message });
      });
    return () => controller.abort();
  }, [activeId, requests]);

  const selected = requests.find((r) => r.id === activeId) || (state.request?.id === activeId ? state.request : null);

  if (!requests.length && !selectedId) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <EmptyArt kind="requests" className="mx-auto mb-4" />
        <h3 className="font-display text-[23px]">No open requests yet</h3>
        <p className="mx-auto mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
          Matching runs from a request. Post one — a blanket, a heater, warm socks — and every nearby offer gets
          scored against it with the reasons shown.
        </p>
        <Button className="mt-5" onClick={onPost}>
          Post a request
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[312px_minmax(0,1fr)]">
      {/* Small screens get a swipeable strip instead of a full-height list, so the
          ranked results are visible without scrolling past six requests. */}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">
        {requests.map((post) => {
          const active = post.id === activeId;
          return (
            <button
              key={post.id}
              onClick={() => onSelect(post.id)}
              aria-current={active ? 'true' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-left transition-colors ${
                active ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-2'
              }`}
            >
              <ItemArt item={post.item} category={post.category} size="thumb" className="!h-8 !w-8 !rounded-full" />
              <span className="text-[12px] font-medium">{post.itemLabel}</span>
            </button>
          );
        })}
      </div>

      <aside className="card hidden h-fit p-2 lg:sticky lg:top-24 lg:block">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="eyebrow">Open requests</span>
          <span className="text-[11px] tabular-nums text-muted">{requests.length}</span>
        </div>
        <div className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
          {requests.map((post) => (
            <RequestRow key={post.id} post={post} active={post.id === activeId} onSelect={onSelect} />
          ))}
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-2 border-b hairline pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Ranked for</p>
              <h2 className="mt-1.5 font-display text-[26px] leading-tight">
                {selected ? selected.itemLabel : 'Pick a request'}
              </h2>
              {selected ? (
                <p className="mt-1 text-[12.5px] text-muted">
                  {selected.zoneLabel} · posted {selected.ageLabel} · {expiryLabel(selected.expiresInHours)}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone="pine">
                <Sparkles size={11} /> {state.pool} open offers checked
              </Chip>
              {state.weather?.now && state.weather?.severity ? (
                <Chip tone={state.weather.severity.score >= 70 ? 'ember' : 'neutral'}>
                  {state.weather.severity.label} · feels like {Math.round(state.weather.now.apparentC)}°
                </Chip>
              ) : null}
            </div>
          </div>
        </div>

        {state.status === 'loading' ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card flex items-center gap-4 p-5">
                <Skeleton className="h-16 w-16 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
                <Skeleton className="h-[62px] w-[62px] rounded-full" />
              </div>
            ))}
          </div>
        ) : null}

        {state.status === 'error' ? (
          <div className="card p-6 text-[13px] text-ember">{state.error}</div>
        ) : null}

        {state.status === 'ready' && state.matches.length === 0 ? (
          <div className="card p-10 text-center">
            <EmptyArt kind="search" className="mx-auto mb-4" />
            <h3 className="font-display text-[22px]">No live offer answers this yet</h3>
            <p className="mx-auto mt-2 max-w-[40ch] text-[13px] leading-relaxed text-muted">
              Nothing in this category is open within 3.5 km right now. The request stays on the board until it
              expires. Refresh the page to check for new offers.
            </p>
          </div>
        ) : null}

        {state.status === 'ready' && state.matches.length > 0 ? (
          <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selectedId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            {state.matches.map((match, index) => (
              <MatchRow key={match.post.id} match={match} index={index} onClaim={mineIds.includes(match.post.id) ? null : onClaim} />
            ))}

            <details className="group card p-4 text-[12.5px] text-ink-2">
              <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
                <ChevronDown size={14} className="transition group-open:rotate-180" /> How this ranking works
              </summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <p>Exact item +45 · same category +18 · base 40</p>
                <p>Distance up to +22, losing 9 per km</p>
                <p>Freshness up to +14, losing 0.35 per hour</p>
                <p>Cold bonus up to +8, weighted by category</p>
              </div>
              <p className="mt-3 text-muted">
                Claimed, resolved and expired posts are removed before scoring, so a rank never points at
                something that is gone. Scores are capped at 99. Ties favor closer offers, then newer ones.
              </p>
            </details>
          </motion.div>
          </AnimatePresence>
        ) : null}
      </section>
    </div>
  );
}
