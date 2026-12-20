import { useState } from 'react';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { Button, Dialog, Field, TextInput } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import ChatSheet from '../chat/ChatSheet.jsx';

export default function ClaimDialog({ open, post, ...props }) {
  if (!open || !post) return null;
  return <Claim key={post.id} post={post} {...props} />;
}

function Claim({ post, defaultName, onClose, onClaim, submitting, onYours }) {
  const [displayName, setName] = useState(defaultName);
  const [contact, setContact] = useState('');
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [chat, setChat] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const data = await onClaim(post.id, { displayName, contact: post.demo ? '' : contact });
    if (data.ok) setResult(data);
    else setErrors(data.errors || {});
  }
  const poster = result?.handoff.poster;
  return <>
    <Dialog open={!chat} onClose={() => !submitting && onClose()} title={poster ? 'Pickup reserved' : 'Claim this offer'}>
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
        <ItemArt item={post.item} category={post.category} size="tile" />
        <div className="min-w-0">
          <h3 className="font-display text-xl">{post.itemLabel}</h3>
          <p className="text-xs text-muted">{post.displayName} · {post.zoneLabel}</p>
        </div>
      </div>
      {post.demo && <p className="mb-4 rounded-xl bg-ember-soft p-3 text-sm text-ember">
        Demo offer. The giver is fictional and cannot reply. Use a nickname to try the chat.
      </p>}
      {poster ? <div className="space-y-4 text-sm">
        <p>You claimed this item from <strong>{poster.displayName}</strong>. Open <strong>Yours</strong> anytime before expiry to see the conversation and pickup details.</p>
        {poster.contact && !post.demo && <p className="rounded-xl bg-pine-soft p-3">Giver’s contact · {poster.contact}</p>}
        <Button className="w-full" onClick={() => setChat(true)}><MessageCircle size={16}/>Open the handover chat</Button>
        <Button className="w-full" variant="secondary" onClick={onYours}>View in Yours</Button>
      </div> : <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-2">This reserves the item for you and opens a private chat with {post.displayName}. Agree on a public meeting spot there.</p>
        <Field label="Display name" error={errors.displayName}>
          <TextInput value={displayName} onChange={e => setName(e.target.value)} placeholder="Ananya" maxLength={40} autoFocus />
        </Field>
        {!post.demo && <Field label="Contact (optional)" error={errors.contact} hint="Only the giver can see this. Leave it blank to use Warmline chat.">
          <TextInput value={contact} onChange={e => setContact(e.target.value)} placeholder="@ananya.campus" />
        </Field>}
        <Button type="submit" className="w-full" disabled={submitting}><ShieldCheck size={16}/>{submitting ? 'Reserving…' : 'Claim and start chat'}</Button>
      </form>}
    </Dialog>
    {chat && <ChatSheet open post={post} token={result.claimerToken} onClose={onYours} />}
  </>;
}
