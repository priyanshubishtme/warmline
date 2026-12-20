import { EmptyArt } from '../../components/Ornaments.jsx';
import { AlertTriangle, Plus, RefreshCw } from 'lucide-react';

import { Button, Skeleton } from '../../components/ui.jsx';
import CompactRow from './CompactRow.jsx';

const LEAD_LABELS = {
  newest: 'Newest first',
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

export default function BoardView({ state, mineIds, onClaim, onMatch, onRetry, onPost, hasFilters, sort }) {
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
        <h3 className="font-display text-[23px]">{hasFilters ? 'Nothing matches those filters' : 'No open posts nearby'}</h3>
        <p className="mx-auto mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
          {hasFilters
            ? 'Widen the radius, clear the item filter, or post what you need — someone nearby probably has it.'
            : 'Choose a different campus zone or add an offer or request.'}
        </p>
        <Button className="mt-5" onClick={onPost}>
          <Plus size={15} /> Post something
        </Button>
      </div>
    );
  }

  const count = state.posts.length;
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-2xl">{count} open {count === 1 ? 'post' : 'posts'}</h3>
        <span className="text-sm text-muted">{LEAD_LABELS[sort]}</span>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {state.posts.map(post => <CompactRow key={post.id} post={post} isMine={mineIds.includes(post.id)}
          onClaim={onClaim} onMatch={onMatch} />)}
      </div>
    </div>
  );
}
