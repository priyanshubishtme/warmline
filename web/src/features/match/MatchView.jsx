import { useEffect, useState } from 'react';
import { ArrowUpRight, Calculator, CheckCircle2, ChevronDown, MapPin } from 'lucide-react';
import { Button, Chip, Skeleton } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { expiryLabel, itemPhrase } from '../../lib/format.js';

function source(post, mine) {
  return post.demo ? 'Demo' : mine ? 'Your' : 'Community';
}

const factors = [
  ['Item', '+45 or +18', 'Exact items earn 45 points. A related item, like a hot water bag for a blanket request, earns 18.'],
  ['Distance', 'Up to +22', 'Start at 22 for the same zone. Subtract 9 per kilometre, down to zero.'],
  ['Recency', 'Up to +14', 'A new offer earns 14 points. It loses 0.35 per hour until the bonus reaches zero.'],
  ['Weather', 'Up to +8', 'Below a feels-like temperature of 12°C, heating gets the largest bonus, then bedding, then clothing.']
];

function ScoringGuide() {
  return (
    <details className="group mt-6 rounded-2xl border border-line bg-surface text-[13px] leading-6 text-ink-2">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-medium text-ink">
        <Calculator size={18} className="shrink-0 text-ember" />
        How is the match score calculated?
        <ChevronDown size={16} className="ml-auto shrink-0 transition group-open:rotate-180" />
      </summary>
      <div className="border-t hairline px-5 py-5 sm:px-6">
        <p className="font-display text-lg text-ink">40 base points + four bonuses</p>
        <p className="mt-1">The score measures how well an offer fits the request. It never rates the student.</p>
        <dl className="my-5 divide-y divide-line border-y hairline">
          {factors.map(([label, points, description]) => (
            <div key={label} className="py-3">
              <dt className="flex justify-between gap-3 font-semibold text-ink">
                {label}<span className="tabular-nums text-pine">{points}</span>
              </dt>
              <dd className="mt-1">{description}</dd>
            </div>
          ))}
        </dl>
        <p className="font-medium text-ink">Example · 82 points</p>
        <p>40 base + 18 for a related item + 13 for 1 km + 7 for a 20-hour-old offer + 4 for cold weather.</p>
        <p className="mt-3 text-xs leading-5 text-muted">Scores round to the nearest point and stop at 99. Ties favor closer offers, then newer ones.</p>
      </div>
    </details>
  );
}

function MatchRow({ match, request, mine, onClaim }) {
  const { post, score, reasons, distanceKm } = match;
  const exact = request.item === post.item;
  const cold = reasons.some(reason => reason.type === 'weather');
  const distance = distanceKm == null ? '' : distanceKm === 0 ? 'Same zone' : distanceKm.toFixed(1) + ' km away';
  return (
    <article className="min-w-0 py-7 sm:py-8">
      <div className="flex items-start gap-4 sm:gap-5">
        <ItemArt item={post.item} category={post.category} size="tile" className="max-sm:!hidden" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-pine">{exact ? 'Exact match' : 'Related item'}{cold && ' · Cold weather bonus'}</p>
          <h4 className="mt-1 font-display text-2xl leading-tight">{post.itemLabel}</h4>
          <p className="mt-1.5 text-xs text-muted">{source(post, mine)} offer · {post.displayName} · {expiryLabel(post.expiresInHours)}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs font-medium text-muted">Match score</p>
          <p className="font-display text-3xl text-pine">{score}<span className="text-sm text-muted"> / 99</span></p>
          <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-pine" style={{ width: (score / 99 * 100) + '%' }} />
          </div>
        </div>
      </div>
      <p className="mt-5 text-sm leading-6 text-ink-2">{post.description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="flex min-w-0 flex-1 basis-40 items-start gap-2 text-[13px] leading-5 text-ink-2">
          <MapPin size={15} className="mt-0.5 shrink-0 text-pine" />
          <span>{post.zoneLabel}{distance && ' · ' + distance}</span>
        </p>
        <Button size="sm" disabled={mine} onClick={() => onClaim(post)}>
          {mine ? 'Your offer' : 'Claim'}{!mine && <ArrowUpRight size={13} />}
        </Button>
      </div>
    </article>
  );
}

export default function MatchView({ requests, selectedId, onSelect, onClaim, mineIds, onPost }) {
  const [state, setState] = useState(null);
  const activeId = selectedId;
  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    api.match({ requestId: activeId }, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ id: activeId, ...data });
      })
      .catch(error => {
        if (!controller.signal.aborted) setState({ id: activeId, error: error.message });
      });
    return () => controller.abort();
  }, [activeId, requests]);

  if (!activeId && !requests.length) return <div className="border-y hairline py-6">
    <p>No open requests yet. Post what you need to compare offers.</p>
    <Button className="mt-4" onClick={onPost}>New post</Button>
  </div>;

  const result = activeId && state?.id === activeId ? state : null;
  const selected = requests.find(post => post.id === activeId) || result?.request;
  const matches = result?.matches || [];
  return <div className="grid min-w-0 grid-cols-1 gap-10 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-14">
    <aside className="min-w-0 self-start lg:sticky lg:top-20">
      <h3 className="mb-6 flex items-center gap-2.5 font-display text-[24px]">
        Open requests
      </h3>
      <select className="w-full truncate rounded-xl border border-ember bg-surface p-3 text-sm lg:hidden"
        aria-label="Choose a request" value={activeId || ''} onChange={event => onSelect(event.target.value)}>
        <option value="">Select a request…</option>
        {activeId && !requests.some(p => p.id === activeId) && <option value={activeId || ''}>Shared request</option>}
        {requests.map(post => <option key={post.id} value={post.id}>{source(post, mineIds.includes(post.id))} request · {post.itemLabel} · {post.displayName} · {post.zoneLabel}</option>)}
      </select>
      <div className="hidden max-h-[min(66vh,620px)] divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-surface px-2 py-2 lg:block">
        {requests.map(post => {
          const active = post.id === activeId;
          return <button key={post.id} aria-pressed={active} onClick={() => onSelect(post.id)}
            className={'flex w-full items-center gap-3 rounded-xl p-4 text-left transition-colors ' +
              (active ? 'bg-ember-soft shadow-[inset_4px_0_var(--ember)]' : 'hover:bg-surface-2')}>
            <ItemArt item={post.item} category={post.category} size="thumb"/>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-1 text-sm font-semibold">{post.itemLabel}
                <span className="text-xs font-medium text-muted">{mineIds.includes(post.id) ? 'Yours' : source(post, false)}</span>
              </span>
              <span className="mt-1 block truncate text-xs text-ink-2">{post.displayName} · {post.zoneLabel}</span>
            </span>
            {active && <CheckCircle2 aria-label="Selected" size={20} className="shrink-0 text-ember"/>}
          </button>;
        })}
      </div>
    </aside>
    <section className="min-w-0">
      <h3 className="mb-6 flex items-center gap-2.5 font-display text-[24px]">{selected ? `Offers for ${itemPhrase(selected)}` : 'Nearby offers'}</h3>
      {!activeId ? <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <p className="font-display text-xl">Which request would you like to explore?</p>
        <p className="mt-3 max-w-lg text-sm leading-6 text-ink-2">Select a request to see nearby offers for the same item and similar alternatives. Nothing is reserved until you claim an offer.</p>
        <p className="mt-5 text-sm leading-6 text-muted">Demo posts are fictional examples. Community posts come from other users.</p>
      </div> : <>
      {selected && <div className="rounded-2xl border border-line bg-surface px-5 py-6 sm:px-7 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="ember">{source(selected, mineIds.includes(selected.id))} request</Chip>
          <strong className="text-sm">{selected.displayName} needs {itemPhrase(selected)}</strong>
        </div>
        <p className="mt-4 text-sm leading-6">{selected.description}</p>
        {selected.demo && <p className="mt-2 text-sm text-ember">This request is fictional. Check each offer’s label before claiming.</p>}
        <p className="mt-3 text-xs text-muted">{selected.zoneLabel} · {expiryLabel(selected.expiresInHours)}</p>
      </div>}
      {selected && <ScoringGuide/>}
      {!result ? <Skeleton className="mt-5 h-44 w-full"/> : result.error ?
        <p role="alert" className="py-6 text-ember">{result.error}</p> :
        <div className="mt-9">
          <p aria-live="polite" className="mb-1 border-b hairline pb-4 text-sm font-medium text-pine">{matches.length} matching {matches.length === 1 ? 'offer' : 'offers'} · Highest score first</p>
          {!matches.length && <p className="py-6 text-sm leading-6 text-ink-2">There are no open offers in this category within 3.5 km. Choose another request or check back later.</p>}
          <div className="divide-y divide-line">
            {matches.map(match => <MatchRow key={match.post.id} request={selected} match={match}
            mine={mineIds.includes(match.post.id)} onClaim={onClaim}/>)}
          </div>
        </div>}
      </>}
    </section>
  </div>;
}
