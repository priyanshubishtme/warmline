import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ChevronDown, MapPin } from 'lucide-react';
import { Button, Skeleton } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { expiryLabel } from '../../lib/format.js';

function source(post, mine) {
  return post.demo ? 'Demo' : mine ? 'Your' : 'Community';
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
  const [pickerOpen, setPickerOpen] = useState(false);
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
  return <div className="grid min-w-0 grid-cols-1 gap-7 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-14">
    <aside className="min-w-0 self-start lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-[22px]">Open requests</h3>
        {activeId && <button aria-expanded={pickerOpen} aria-controls="request-options"
          onClick={() => setPickerOpen(open => !open)}
          className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-3 text-sm font-medium lg:hidden">
          {pickerOpen ? 'Close' : 'Change request'}
          <ChevronDown size={16} className={pickerOpen ? 'rotate-180' : ''}/>
        </button>}
      </div>
      <div id="request-options" className={`mt-4 max-h-[min(55vh,620px)] divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-surface p-2 lg:block lg:max-h-[min(66vh,620px)] ${activeId && !pickerOpen ? 'hidden' : ''}`}>
        {requests.map(post => {
          const active = post.id === activeId;
          return <button key={post.id} aria-pressed={active} onClick={() => { setPickerOpen(false); onSelect(post.id); }}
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
      {!activeId ? <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <p className="font-display text-xl">Which request would you like to explore?</p>
        <p className="mt-3 max-w-lg text-sm leading-6 text-ink-2">Select a request to see nearby offers for the same item and similar alternatives. Nothing is reserved until you claim an offer.</p>
        <p className="mt-5 text-sm leading-6 text-muted">Demo posts are fictional examples. Community posts come from other users.</p>
      </div> : !result ? <Skeleton className="h-44 w-full"/> : result.error ?
        <p role="alert" className="py-6 text-ember">{result.error}</p> :
        <div>
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b hairline pb-4">
            <h3 aria-live="polite" className="font-display text-[22px]">
              {matches.length} matching {matches.length === 1 ? 'offer' : 'offers'}
            </h3>
            {matches.length > 1 && <span className="text-xs font-medium text-muted">Highest score first</span>}
          </header>
          {!matches.length && <p className="py-6 text-sm leading-6 text-ink-2">There are no open offers in this category within 3.5 km. Choose another request or check back later.</p>}
          <div className="divide-y divide-line">
            {matches.map(match => <MatchRow key={match.post.id} request={selected} match={match}
              mine={mineIds.includes(match.post.id)} onClaim={onClaim}/>)}
          </div>
        </div>}
    </section>
  </div>;
}
