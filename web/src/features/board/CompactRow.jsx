import { ArrowUpRight, Gift, Search, MapPin } from 'lucide-react';
import { Button } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { expiryLabel, itemPhrase } from '../../lib/format.js';

export default function CompactRow({ post, isMine, onClaim, onMatch }) {
  const offer = post.kind === 'offer';
  const Icon = offer ? Gift : Search;
  return (
    <article data-kind={post.kind} className="card flex min-w-0 flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <ItemArt item={post.item} category={post.category} size="tile" className="!h-14 !w-14" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ' +
              (offer ? 'bg-pine-soft text-pine' : 'bg-ember-soft text-ember')}>
              <Icon size={13}/>{offer ? 'Offer' : 'Request'}
            </span>
            {post.demo && <span className="text-xs font-semibold text-ember">Demo</span>}
            <span className="text-xs text-muted">{isMine ? 'Yours' : expiryLabel(post.expiresInHours)}</span>
          </div>
          <h3 className="mt-1 font-display text-[21px] leading-tight">{post.itemLabel}</h3>
        </div>
      </div>
      <div className="flex-1 text-[13px] leading-5 text-ink-2">
        <p className="mb-1 font-medium text-ink">{post.displayName} {offer ? 'is offering' : 'needs'} {itemPhrase(post)}</p>
        <p>{post.description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t hairline pt-3">
        <div className="min-w-0 flex-1 basis-32 text-xs leading-5 text-muted">
          <p className="flex items-start gap-1"><MapPin size={14} className="mt-0.5 shrink-0"/>{post.zoneLabel}</p>
          {post.distanceKm != null && <p className="pl-[18px]">{post.distanceKm === 0 ? 'In your selected zone' : post.distanceKm.toFixed(1) + ' km from your zone'}</p>}
        </div>
        {offer ? <Button size="sm" disabled={isMine || post.status !== 'open'} onClick={() => onClaim(post)}>
          {isMine ? 'Your offer' : 'Claim offer'} {!isMine && <ArrowUpRight size={13}/>}
        </Button> : <Button size="sm" variant="secondary" onClick={() => onMatch(post)}>
          Find a match <ArrowUpRight size={13}/>
        </Button>}
      </div>
    </article>
  );
}
