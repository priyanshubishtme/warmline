import { ArrowUpRight, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, TimeMeter } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { distanceLabel, expiryLabel } from '../../lib/format.js';

/**
 * The lead post. One card gets the weight, so the board opens on a story
 * rather than on a matrix of equal tiles.
 */
export default function FeatureCard({ post, ttlHours, isMine, onClaim, onMatch, leadLabel }) {
  const ttl = ttlHours?.[post.kind] ?? 72;
  const ratio = Math.max(0, Math.min(1, post.expiresInHours / ttl));
  const urgent = post.expiresInHours < 10;
  const isOffer = post.kind === 'offer';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card card-lift group grid overflow-hidden md:grid-cols-[.55fr_1fr]"
    >
      <div className="relative min-h-[152px] md:min-h-[210px]">
        <ItemArt
          item={post.item}
          category={post.category}
          label={post.itemLabel}
          align="center"
          className="h-full min-h-[152px] md:min-h-[210px] w-full"
        />
        <div className="absolute left-4 top-4 flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-[5px] text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white ${
              isOffer ? 'bg-pine' : 'bg-ember'
            }`}
          >
            {isOffer ? 'Offer' : 'Request'}
          </span>
          {isMine ? (
            <span className="rounded-full bg-black/35 px-2.5 py-[5px] text-[10.5px] font-medium text-white">Yours</span>
          ) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0">
          <TimeMeter ratio={ratio} tone={urgent ? 'var(--ember)' : 'var(--pine)'} />
        </div>
      </div>

      <div className="flex flex-col p-5 sm:px-8 sm:py-6">
        <p className="eyebrow">{leadLabel}</p>
        <h3 className="mt-2 text-[clamp(24px,2.4vw,32px)] leading-[1.04]">{post.itemLabel}</h3>
        <p className="mt-2 max-w-[64ch] text-[14px] leading-relaxed text-ink-2">{post.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin size={11} /> {distanceLabel(post.distanceKm) || post.zoneLabel}
          </span>
          <span className="text-line-strong">·</span>
          <span>{post.displayName}</span>
          <span className="text-line-strong">·</span>
          <span>{post.zoneLabel}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-[11.5px] font-medium text-ink-2">{expiryLabel(post.expiresInHours)}</span>
          {isOffer ? (
            <Button onClick={() => onClaim(post)} disabled={isMine || post.status !== 'open'}>
              Claim it <ArrowUpRight size={14} />
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => onMatch(post)}>
              Find a match <ArrowUpRight size={14} />
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
