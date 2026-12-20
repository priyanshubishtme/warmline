import { ArrowUpRight } from 'lucide-react';
import { Button } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { distanceLabel, expiryLabel } from '../../lib/format.js';

/** The tail of the board: dense enough to scan, quiet enough not to compete. */
export default function CompactRow({ post, isMine, onClaim, onMatch }) {
  const isOffer = post.kind === 'offer';
  return (
    <div className="flex items-center gap-3 border-t hairline px-4 py-3 transition-colors first:border-t-0 hover:bg-surface-2/60">
      <ItemArt item={post.item} category={post.category} size="thumb" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="truncate text-[13.5px] font-medium text-ink">{post.itemLabel}</p>
          <span
            className={`shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.12em] ${
              isOffer ? 'text-pine' : 'text-ember'
            }`}
          >
            {isOffer ? 'Offer' : 'Request'}
          </span>
          {isMine ? <span className="shrink-0 text-[9.5px] uppercase tracking-[0.12em] text-muted">Yours</span> : null}
        </div>
        <p className="truncate text-[12px] text-muted">{post.description}</p>
      </div>

      <div className="hidden shrink-0 flex-col items-end text-[11px] leading-snug text-muted sm:flex">
        <span>{distanceLabel(post.distanceKm) || post.zoneLabel}</span>
        <span className={post.expiresInHours < 10 ? 'text-ember' : ''}>{expiryLabel(post.expiresInHours)}</span>
      </div>

      {isOffer ? (
        <Button size="sm" variant="secondary" onClick={() => onClaim(post)} disabled={isMine || post.status !== 'open'}>
          Claim <ArrowUpRight size={12} />
        </Button>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => onMatch(post)} className="!px-3">
          Match <ArrowUpRight size={12} />
        </Button>
      )}
    </div>
  );
}
