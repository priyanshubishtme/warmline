import { EmptyArt } from '../../components/Ornaments.jsx';
import { AlertTriangle, Plus, RefreshCw } from 'lucide-react';

import { Button, Skeleton } from '../../components/ui.jsx';
import FeatureCard from './FeatureCard.jsx';
import CompactRow from './CompactRow.jsx';

const LEAD_LABELS = {
  newest: 'Newest post',
  closest: 'Closest to you',
  ending: 'Ending soonest',
  warmth: 'Warmest first'
};

function Skeletons() {
  return <div className="space-y-5">
    <Skeleton className="h-56 w-full" />
    {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
  </div>;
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
  return (
    <div className="space-y-7">
      <FeatureCard key={lead.id} post={lead} leadLabel={LEAD_LABELS[sort] || LEAD_LABELS.newest}
        isMine={mineIds.includes(lead.id)} ttlHours={meta?.ttlHours} onClaim={onClaim} onMatch={onMatch} />
      {others.length > 0 && <div className="divide-y divide-line border-b hairline">
        {others.map(post => <CompactRow key={post.id} post={post} isMine={mineIds.includes(post.id)}
          onClaim={onClaim} onMatch={onMatch} />)}
      </div>}
    </div>
  );
}
