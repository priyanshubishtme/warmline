import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ChevronDown, MapPin } from 'lucide-react';
import { Button, Chip, Skeleton } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { expiryLabel, itemPhrase } from '../../lib/format.js';

function ScoringGuide() {
  return <details className="group mt-4 border-y hairline py-3 text-[13px] leading-6 text-ink-2">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink">
      How is the match score calculated?
      <ChevronDown size={16} className="transition group-open:rotate-180"/>
    </summary>
    <p className="mt-3">Scores measure how well an offer fits this request. They don’t rate students. Each eligible offer starts with 40 points.</p>
    <dl className="my-3 grid gap-3 sm:grid-cols-2">
      {[
        ['Item · +45 or +18', 'An exact match earns 45. An alternative in the same category earns 18, like a hot water bag for a blanket request.'],
        ['Distance · up to +22', 'The same zone earns 22. Each kilometre between zones subtracts 9 from that bonus.'],
        ['Recency · up to +14', 'A new offer earns 14. The bonus drops by 0.35 per hour until it reaches zero.'],
        ['Cold weather · up to +8', 'When it feels colder than 12°C, heating gets the largest bonus, followed by bedding and clothing.']
      ].map(([title, text]) => <div key={title}><dt className="font-semibold text-ink">{title}</dt><dd>{text}</dd></div>)}
    </dl>
    <p>Scores are rounded and capped at 99. A tie goes to the closer offer, then the newer one. Locations are approximate, so agree on a meeting point in chat.</p>
  </details>;
}

function MatchRow({ match, request, mine, onClaim }) {
  const { post, score, reasons, distanceKm } = match;
  const exact = request.item === post.item;
  const cold = reasons.some(reason => reason.type === 'weather');
  return <article className="card min-w-0 p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <ItemArt item={post.item} category={post.category} size="tile" className="max-sm:!hidden" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-pine">{exact ? 'Exact item' : 'Alternative in the same category'}</p>
        <h4 className="mt-1 font-display text-[22px] leading-tight">{post.itemLabel}</h4>
        <p className="mt-1 text-xs text-muted">Offered by {post.displayName} · {post.ageLabel}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-xs font-medium text-muted">Match score</p>
        <p className="font-display text-3xl text-pine">{score}<span className="text-sm text-muted"> / 99</span></p>
        <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-pine" style={{ width: (score / 99 * 100) + '%' }}/>
        </div>
      </div>
    </div>
    <p className="mt-4 text-sm leading-6 text-ink-2">{post.description}</p>
    <div className="mt-3 flex items-center gap-2 text-[13px] font-medium"><MapPin size={15} className="shrink-0 text-pine"/>{post.zoneLabel}</div>
    <p className="mt-1 text-xs leading-5 text-muted">
      {distanceKm == null ? 'Distance unavailable' : distanceKm === 0 ? 'Same campus zone as the request' : distanceKm.toFixed(1) + ' km from the request’s zone'}
      {cold ? ' · Cold weather bonus applied' : ''}
    </p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t hairline pt-3">
      <span className="text-xs text-muted">{expiryLabel(post.expiresInHours)}</span>
      <Button size="sm" disabled={mine} onClick={() => onClaim(post)}>{mine ? 'Your offer' : 'Claim'}{!mine && <ArrowUpRight size={13}/>}</Button>
    </div>
  </article>;
}

export default function MatchView({ requests, selectedId, onSelect, onClaim, mineIds, onPost }) {
  const [state, setState] = useState(null);
  const activeId = selectedId || requests[0]?.id;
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

  if (!activeId) return <div className="border-y hairline py-6">
    <p>No open requests yet. Post what you need to compare offers.</p>
    <Button className="mt-4" onClick={onPost}>New post</Button>
  </div>;

  const result = state?.id === activeId ? state : null;
  const selected = requests.find(post => post.id === activeId) || result?.request;
  const matches = result?.matches || [];
  return <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10">
    <aside className="min-w-0 self-start lg:sticky lg:top-20">
      <h3 className="mb-4 flex items-center gap-2 font-display text-[22px]">
        <span className="text-ember">1.</span> Choose a request
      </h3>
      <select className="w-full truncate rounded-xl border border-ember bg-surface p-3 text-sm lg:hidden"
        aria-label="Choose a request" value={activeId} onChange={event => onSelect(event.target.value)}>
        {!requests.some(p => p.id === activeId) && <option value={activeId}>Shared request</option>}
        {requests.map(post => <option key={post.id} value={post.id}>{post.itemLabel} · {post.displayName} · {post.zoneLabel}</option>)}
      </select>
      <div className="hidden max-h-[min(66vh,620px)] space-y-2 overflow-y-auto pr-2 lg:block">
        {requests.map(post => {
          const active = post.id === activeId;
          return <button key={post.id} aria-pressed={active} onClick={() => onSelect(post.id)}
            className={'flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ' +
              (active ? 'border-ember bg-ember-soft shadow-[inset_4px_0_var(--ember)]' : 'border-line bg-surface hover:border-ember')}>
            <ItemArt item={post.item} category={post.category} size="thumb"/>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{post.itemLabel}</span>
              <span className="mt-1 block truncate text-xs text-ink-2">{post.displayName} · {post.zoneLabel}</span>
            </span>
            {active && <CheckCircle2 aria-label="Selected" size={20} className="shrink-0 text-ember"/>}
          </button>;
        })}
      </div>
    </aside>
    <section className="min-w-0">
      <h3 className="mb-4 flex items-center gap-2 font-display text-[22px]"><span className="text-pine">2.</span> Compare offers</h3>
      {selected && <div className="rounded-2xl border border-line bg-surface px-5 py-4 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="ember">Selected request</Chip>
          <strong className="text-sm">{selected.displayName} needs {itemPhrase(selected)}</strong>
        </div>
        <p className="mt-2 text-sm leading-6">{selected.description}</p>
        <p className="mt-2 text-xs text-muted">{selected.zoneLabel} · {expiryLabel(selected.expiresInHours)}</p>
      </div>}
      <ScoringGuide/>
      {!result ? <Skeleton className="mt-5 h-44 w-full"/> : result.error ?
        <p role="alert" className="py-6 text-ember">{result.error}</p> :
        <div className="mt-5 space-y-4">
          <p aria-live="polite" className="text-sm font-medium text-pine">{matches.length} matching {matches.length === 1 ? 'offer' : 'offers'} · Highest score first</p>
          {!matches.length && <p className="text-sm leading-6 text-ink-2">There are no open offers in this category within 3.5 km. Choose another request or check back later.</p>}
          {matches.map(match => <MatchRow key={match.post.id} request={selected} match={match}
            mine={mineIds.includes(match.post.id)} onClaim={onClaim}/>)}
        </div>}
    </section>
  </div>;
}
