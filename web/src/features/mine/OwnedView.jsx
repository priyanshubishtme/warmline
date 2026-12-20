import { EmptyArt } from '../../components/Ornaments.jsx';
import { useEffect, useState } from 'react';
import { CheckCheck, Clock, Inbox, Mail, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { Button, Chip, Skeleton } from '../../components/ui.jsx';
import ChatSheet from '../chat/ChatSheet.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { expiryLabel } from '../../lib/format.js';

function statusOf(post) {
  if (post.status === 'claimed') return { label: 'Claimed', tone: 'pine' };
  if (post.status === 'resolved') return { label: 'Found', tone: 'neutral' };
  if (post.expiresInHours <= 0) return { label: 'Expired', tone: 'neutral' };
  return { label: 'Open', tone: 'ember' };
}

function OwnedCard({ entry, record, onResolve, onRemove, onChat }) {
  const post = record?.post;
  const status = post ? statusOf(post) : null;

  return (
    <div className="card overflow-hidden">
      <div className="flex items-start gap-3 p-5">
        <ItemArt item={post?.item || entry.item} category={post?.category} size="tile" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[20px] leading-tight">{post?.itemLabel || entry.itemLabel}</h3>
            {status ? <Chip tone={status.tone}>{status.label}</Chip> : null}
            <span className="text-[11px] text-muted">{post?.zoneLabel}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-2">
            {post?.description || 'Loading your post…'}
          </p>
          {post ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
              <Clock size={11} /> {expiryLabel(post.expiresInHours)} · your contact: {post.contact}
            </p>
          ) : null}
        </div>
      </div>

      {post?.claim ? (
        <div className="border-t hairline bg-pine-soft/60 px-5 py-3.5">
          <p className="eyebrow text-pine">Claimed by</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium">{post.claim.displayName}</p>
            <p className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-2">
              <Mail size={12} /> {post.claim.contact}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t hairline px-5 py-3">
        <div className="flex items-center gap-2">
          {post?.status === 'open' && post.kind === 'request' && post.expiresInHours > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => onResolve(post.id, entry.token)}>
              <CheckCheck size={13} /> Mark as found
            </Button>
          ) : null}
          {post?.claim ? (
            <Button size="sm" variant="secondary" onClick={() => onChat(post, entry.token)}>
              <MessageCircle size={13} /> Handover chat
            </Button>
          ) : null}
          {!post?.claim && post?.status !== 'open' ? (
            <span className="text-[11.5px] text-muted">{post?.kind === 'offer' ? 'Offers close when claimed' : 'Closed'}</span>
          ) : null}
        </div>
        <button
          onClick={() => onRemove(entry.id)}
          className="inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-ember"
        >
          <Trash2 size={12} /> Remove
        </button>
      </div>
    </div>
  );
}

export default function OwnedView({ mine, onPost, onResolve, onRemove, refreshKey }) {
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState(null);

  useEffect(() => {
    if (!mine.length) {
      setRecords({});
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all(
      mine.filter(entry => entry.role !== 'claimer').map((entry) =>
        api
          .own(entry.id, entry.token)
          .then((data) => [entry.id, { post: data.post }])
          .catch((error) => [entry.id, { error: error.message }])
      )
    ).then((pairs) => {
      if (cancelled) return;
      setRecords(Object.fromEntries(pairs));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mine, refreshKey]);

  if (!mine.length) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <EmptyArt kind="yours" className="mx-auto mb-4" />
        <h3 className="font-display text-[23px]">Nothing of yours on the board</h3>
        <p className="mx-auto mt-2 max-w-[36ch] text-[13px] leading-relaxed text-muted">
          Posts you create show up here with their status, and the claim handover when someone takes an offer.
          Your access key stays in this browser.
        </p>
        <Button className="mt-5" onClick={onPost}>
          <Plus size={15} /> Post something
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {mine.map((entry) => {
        if (entry.role === 'claimer') {
          return (
            <div key={entry.id} className="card p-5">
              <p className="eyebrow">You claimed</p>
              <h3 className="mt-2 font-display text-xl">{entry.itemLabel} · {entry.zoneLabel}</h3>
              <p className="my-3 text-sm text-muted">Arrange pickup with {entry.displayName}</p>
              <div className="flex items-center justify-between">
                <Button size="sm" onClick={() => setChat({ post: entry, token: entry.token })}>
                  <MessageCircle size={14} /> Handover chat
                </Button>
                <button className="text-xs text-muted" onClick={() => onRemove(entry.id)}>Remove</button>
              </div>
            </div>
          );
        }
        const record = records[entry.id];
        if (loading && !record) {
          return (
            <div key={entry.id} className="card space-y-3 p-5">
              <Skeleton className="h-16 w-16 rounded-2xl" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-full" />
            </div>
          );
        }
        if (record?.error) {
          return (
            <div key={entry.id} className="card p-5 text-[12.5px] text-muted">
              {entry.itemLabel || 'A post'} — {record.error}
            </div>
          );
        }
        return (
          <OwnedCard
            key={entry.id}
            entry={entry}
            record={record}
            onResolve={onResolve}
            onRemove={onRemove}
            onChat={(post, token) => setChat({ post, token })}
          />
        );
      })}

      <ChatSheet
        open={Boolean(chat)}
        onClose={() => setChat(null)}
        post={chat?.post || null}
        token={chat?.token}
      />
    </div>
  );
}
