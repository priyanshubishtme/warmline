import { ArrowUpRight, MapPin, Timer } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, Chip, TimeMeter } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { distanceLabel, expiryLabel } from '../../lib/format.js';

export default function PostCard({ post, ttlHours, isMine, onClaim, onMatch, index = 0 }) {
  const ttl = ttlHours?.[post.kind] ?? 72;
  const ratio = Math.max(0, Math.min(1, post.expiresInHours / ttl));
  const urgent = post.expiresInHours < 10;
  const isOffer = post.kind === 'offer';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.24) }}
      className="card card-lift group flex flex-col overflow-hidden"
    >
      <div className="relative">
        <ItemArt
          item={post.item}
          category={post.category}
          label={post.itemLabel}
          className="h-[136px] w-full"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-[4px] text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
              isOffer ? 'bg-pine text-white' : 'bg-ember text-white'
            }`}
          >
            {isOffer ? 'Offer' : 'Request'}
          </span>
          {isMine ? (
            <span className="rounded-full bg-black/35 px-2 py-[4px] text-[10.5px] font-medium text-white">Yours</span>
          ) : null}
        </div>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-[4px] text-[10.5px] font-medium text-white backdrop-blur-sm">
          <Timer size={10} /> {expiryLabel(post.expiresInHours)}
        </span>
      </div>

      <TimeMeter ratio={ratio} tone={urgent ? 'var(--ember)' : 'var(--pine)'} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[21px] leading-tight">{post.itemLabel}</h3>
          <span className="mt-1 inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-muted">
            <MapPin size={11} /> {distanceLabel(post.distanceKm) || post.zoneLabel}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{post.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-ink">{post.displayName}</p>
            <p className="truncate text-[11px] text-muted">{post.zoneLabel}</p>
          </div>
          {isOffer ? (
            <Button size="sm" onClick={() => onClaim(post)} disabled={isMine || post.status !== 'open'}>
              Claim <ArrowUpRight size={13} />
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => onMatch(post)}>
              Match <ArrowUpRight size={13} />
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
