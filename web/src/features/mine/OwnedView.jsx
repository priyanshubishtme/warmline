import { useEffect, useState } from 'react';
import { CheckCheck, MessageCircle, RefreshCw, UserRound } from 'lucide-react';
import { Button, Chip, Skeleton } from '../../components/ui.jsx';
import ChatSheet from '../chat/ChatSheet.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { api } from '../../lib/api.js';
import { expiryLabel } from '../../lib/format.js';

function ActivityCard({ entry, post, onMatch, onChat, onResolve }) {
  const collecting = entry.role === 'claimer';
  const request = post.kind === 'request';
  const partner = post.claim;
  const done = Boolean(post.completedAt);
  const open = post.status === 'open' && post.expiresInHours > 0;
  const status = done ? 'Picked up' : partner ? 'Pickup pending' : open ? 'Open' :
    post.status === 'resolved' ? 'Found' : 'Expired';
  return <article className="card flex flex-col overflow-hidden">
    <div className="flex items-center gap-4 px-5 py-4">
      <ItemArt item={post.item} category={post.category} size="thumb"/>
      <div className="min-w-0 flex-1">
        <p className="eyebrow">{collecting ? 'You claimed' : request ? 'You requested' : 'You offered'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl">{post.itemLabel}</h3>
          <Chip tone={partner && !done ? 'ember' : 'pine'}>{status}</Chip>
        </div>
        <p className="mt-1 text-xs text-muted">{post.zoneLabel} · {expiryLabel(post.expiresInHours)}</p>
      </div>
    </div>
    <p className="px-5 pb-4 text-sm text-ink-2">{post.description}</p>
    {partner && <div className="mx-5 mb-4 rounded-xl bg-pine-soft p-3 text-sm">
      <p className="text-pine">{collecting ? 'Giver' : 'Claimed by'} · <strong>{partner.displayName}</strong></p>
      {post.demo ? <p className="mt-1 text-xs">Practice chat only. This fictional giver cannot respond.</p> :
        <p className="mt-1 select-text">{partner.contact || 'Contact through Warmline chat'}</p>}
    </div>}
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t hairline p-4">
      {partner ? <>
        <Button size="sm" onClick={onChat}><MessageCircle size={14}/>{done ? 'View chat' : 'Handover chat'}</Button>
        {!done && <Button size="sm" variant="secondary" onClick={() => {
          if (window.confirm('Has the item changed hands? This closes the chat for both of you.')) onResolve(entry.id, entry.token);
        }}><CheckCheck size={14}/>Confirm pickup</Button>}
      </> : open && request ? <>
        <Button size="sm" onClick={() => onMatch(post)}>Find offers</Button>
        <Button size="sm" variant="secondary" onClick={() => onResolve(entry.id, entry.token)}>Mark as found</Button>
      </> : <p className="text-xs text-muted">{open ? 'When someone claims this offer, their chat will appear here.' : 'This post has left the board.'}</p>}
    </div>
  </article>;
}

export default function OwnedView({ mine, onPost, onResolve, onRemove, refreshKey, profile, onProfile, onMatch }) {
  const [records, setRecords] = useState({});
  const [chat, setChat] = useState(null);
  const [tab, setTab] = useState('All');
  useEffect(() => { setTab('All'); }, [mine]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!mine.length) return;
    let active = true;
    let running = false;
    async function load() {
      if (running || !active) return;
      running = true;
      const next = {};
      // Keep within the API's request budget even for a busy profile.
      for (let i = 0; i < mine.length && active; i += 5) {
        await Promise.all(mine.slice(i, i + 5).map(async entry => {
          try { next[entry.id] = await api.own(entry.id, entry.token); }
          catch (error) { next[entry.id] = { error: error.message, gone: error.status === 404 }; }
        }));
        if (i + 5 < mine.length) await new Promise(resolve => setTimeout(resolve, 400));
      }
      if (active) setRecords(next);
      running = false;
    }
    load();
    const timer = setInterval(() => {
      const rect = document.getElementById('yours')?.getBoundingClientRect();
      if (!document.hidden && rect?.top < innerHeight && rect?.bottom > 0) load();
    }, 12000);
    return () => { active = false; clearInterval(timer); };
  }, [mine, refreshKey, tick]);

  const groups = {
    All: mine,
    Pickups: mine.filter(e => e.role === 'claimer' || records[e.id]?.post?.claim),
    Offers: mine.filter(e => e.role !== 'claimer' && e.kind === 'offer'),
    Requests: mine.filter(e => e.kind === 'request')
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button onClick={onProfile} className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm">
        <UserRound size={15}/><span className="truncate">{profile.name || 'My profile'}</span><span className="text-xs text-ember">Manage</span>
      </button>
      <button className="inline-flex items-center gap-2 text-xs text-muted" onClick={() => setTick(n => n + 1)}><RefreshCw size={14}/>Refresh</button>
    </div>
    <div className="flex flex-wrap gap-2">
      {Object.entries(groups).map(([name, rows]) => <button key={name} aria-pressed={tab === name}
        className="rounded-full border border-line bg-surface px-4 py-2 text-[13px] aria-pressed:bg-ink aria-pressed:text-paper"
        onClick={() => setTab(name)}>{name} · {rows.length}</button>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {groups[tab].map(entry => {
        const record = records[entry.id];
        if (!record) return <Skeleton key={entry.id} className="h-40"/>;
        if (record.error) return <div key={entry.id} className="card p-5 text-sm">{entry.itemLabel || entry.item} · {record.error}
          {record.gone && <button className="ml-2 underline" onClick={() => onRemove(entry.id)}>Dismiss</button>}
        </div>;
        return <ActivityCard key={entry.id} entry={entry} post={record.post} onResolve={onResolve} onMatch={onMatch}
          onChat={() => setChat({ post: record.post, token: entry.token })} />;
      })}
    </div>
    {!groups[tab].length && <div className="card p-8 text-center">
      <h3 className="font-display text-2xl">{tab === 'All' ? 'Your first exchange starts here' : 'No ' + tab.toLowerCase() + ' yet'}</h3>
      <p className="my-4 text-sm text-muted">Post a spare item, ask for one or claim an offer on the board.</p>
      <Button onClick={onPost}>Post something</Button>
    </div>}
    {chat && <ChatSheet open post={chat.post} token={chat.token} onClose={() => { setChat(null); setTick(n => n + 1); }} />}
  </div>;
}
