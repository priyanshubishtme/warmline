import { EmptyArt } from '../../components/Ornaments.jsx';
import { AlertTriangle, Plus, RefreshCw, Snowflake } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { Button, Skeleton } from '../../components/ui.jsx';
import FeatureCard from './FeatureCard.jsx';
import PostCard from './PostCard.jsx';
import CompactRow from './CompactRow.jsx';

const LEAD_LABELS = {
  newest: 'Just posted',
  closest: 'Closest to you',
  ending: 'Ending soonest',
  warmth: 'Warmest first'
};

function Skeletons() {
  return (
    <div className="space-y-5">
      <div className="card grid overflow-hidden lg:grid-cols-2">
        <Skeleton className="h-[240px] w-full rounded-none" />
        <div className="space-y-3 p-7">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="mt-6 h-10 w-32 rounded-full" />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <Skeleton className="h-[139px] w-full rounded-none" />
            <div className="space-y-2.5 p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BoardView({ state, meta, mineIds, onClaim, onMatch, onRetry, onPost, hasFilters, sort }) {
  if (state.status === 'loading') return <Skeletons />;

  if (state.status === 'error') {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full bg-ember-soft text-ember">
          <AlertTriangle size={18} />
        </div>
        <h3 className="font-display text-[21px]">The board is not reachable</h3>
        <p className="mt-2 text-[13px] text-muted">{state.error}</p>
        <Button className="mt-5" variant="secondary" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </Button>
      </div>
    );
  }

  if (state.posts.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <EmptyArt kind={hasFilters ? 'search' : 'board'} className="mx-auto mb-4" />
        <h3 className="font-display text-[23px]">{hasFilters ? 'Nothing matches those filters' : 'The board is empty'}</h3>
        <p className="mx-auto mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
          {hasFilters
            ? 'Widen the radius, clear the item filter, or post what you need — someone nearby probably has it.'
            : 'Post the first offer or request. It takes four fields and leaves the board on its own.'}
        </p>
        <Button className="mt-5" onClick={onPost}>
          <Plus size={15} /> Post something
        </Button>
      </div>
    );
  }

  const [lead, ...others] = state.posts;
  const middle = others.slice(0, 3);
  const tail = others.slice(3);

  const shared = { mineIds, onClaim, onMatch, ttlHours: meta?.ttlHours };

  return (
    <div className="space-y-5">
      <AnimatePresence mode="popLayout">
        <FeatureCard
          key={lead.id}
          post={lead}
          leadLabel={LEAD_LABELS[sort] || LEAD_LABELS.newest}
          isMine={mineIds.includes(lead.id)}
          ttlHours={meta?.ttlHours}
          onClaim={onClaim}
          onMatch={onMatch}
        />
      </AnimatePresence>

      {middle.length ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {middle.map((post, index) => (
              <PostCard
                key={post.id}
                post={post}
                index={index}
                isMine={mineIds.includes(post.id)}
                onClaim={onClaim}
                onMatch={onMatch}
                ttlHours={shared.ttlHours}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : null}

      {tail.length ? (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b hairline px-4 py-3">
            <span className="eyebrow">Also on the board</span>
            <span className="text-[11px] tabular-nums text-muted">{tail.length} more</span>
          </div>
          <AnimatePresence initial={false}>
            {tail.map((post) => (
              <CompactRow
                key={post.id}
                post={post}
                isMine={mineIds.includes(post.id)}
                onClaim={onClaim}
                onMatch={onMatch}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}
