import { DrawnTick, WaitingArt } from '../../components/Ornaments.jsx';
import { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { Button, Dialog, Field, TextInput } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import ChatSheet from '../chat/ChatSheet.jsx';
import { contactActions, copyText } from '../../lib/contact.js';

export default function ClaimDialog({ open, post, onClose, onClaim, submitting }) {
  const [form, setForm] = useState({ displayName: '', contact: '' });
  const [errors, setErrors] = useState({});
  const [handoff, setHandoff] = useState(null);
  const [claimerToken, setClaimerToken] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setForm({ displayName: '', contact: '' });
      setHandoff(null);
      setClaimerToken(null);
      setChatOpen(false);
      setErrors({});
      setCopied(false);
    }
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    const result = await onClaim(post.id, form);
    if (result.ok) {
      setHandoff(result.handoff);
      setClaimerToken(result.claimerToken || null);
    } else if (result.errors) setErrors(result.errors);
  };

  const copy = async () => {
    const ok = await copyText(handoff.poster.contact);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  };

  const actions = handoff && post
    ? contactActions(handoff.poster.contact, {
        subject: 'Warmline handover',
        body: `Hi ${handoff.poster.displayName}, I claimed the ${post.itemLabel} on Warmline. When can I pick it up?`
      })
    : [];

  if (!post) return null;

  return (
    <>
    <Dialog open={open && !chatOpen} onClose={onClose} title={handoff ? 'It is yours' : 'Claim this offer'}>
      <div className="mb-4 flex items-center gap-3 rounded-[16px] border border-line bg-surface p-3">
        <ItemArt item={post.item} category={post.category} size="thumb" />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{post.itemLabel}</p>
          <p className="truncate text-[11.5px] text-muted">
            {post.displayName} · {post.zoneLabel}
          </p>
        </div>
      </div>

      {handoff ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <DrawnTick className="shrink-0 text-pine" />
            <p className="text-[12.5px] leading-relaxed text-muted">
              Claimed and taken off the board. Nothing else to do here but agree a time.
            </p>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-2">
            The offer is off the board. Reach {handoff.poster.displayName} once to arrange the handover — this is
            the only time contact details are exchanged.
          </p>
          <div className="rounded-[16px] border border-line bg-surface p-4">
            <p className="eyebrow">Their contact</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="truncate text-[14px] font-medium">{handoff.poster.contact}</p>
              <button
                onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] text-ink-2 hover:border-line-strong"
              >
                {copied ? <Check size={11} className="text-pine" /> : <Copy size={11} />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {actions.map((action) => (
              <a
                key={action.id}
                href={action.href}
                target={action.external ? '_blank' : undefined}
                rel={action.external ? 'noreferrer' : undefined}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface text-[12px] font-medium text-ink hover:border-line-strong"
              >
                {action.label}
              </a>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Those open your own mail or messaging app with the message ready. Nothing is sent from here.
          </p>

          <Button className="w-full" onClick={() => setChatOpen(true)}>
            <MessageCircle size={15} /> Open the handover chat
          </Button>
          <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
            <ShieldCheck size={12} className="mt-0.5 shrink-0" />
            {handoff.poster.displayName} now has your handle ({handoff.you.contact}) and nothing else.
          </p>
          <Button className="w-full" variant="ghost" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-[13px] leading-relaxed text-ink-2">
            Claiming is one conditional write: if someone else gets there first, this fails and the offer stays
            with them. Your details go to the poster only.
          </p>
          <Field label="Your name" error={errors.displayName}>
            <TextInput
              value={form.displayName}
              onChange={(e) => setForm((c) => ({ ...c, displayName: e.target.value }))}
              invalid={Boolean(errors.displayName)}
              placeholder="Ananya"
              autoFocus
            />
          </Field>
          <Field label="How to reach you" error={errors.contact} hint="Chat handle or email. No phone numbers.">
            <TextInput
              value={form.contact}
              onChange={(e) => setForm((c) => ({ ...c, contact: e.target.value }))}
              invalid={Boolean(errors.contact)}
              placeholder="@ananya.campus"
            />
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? <WaitingArt kind="snow" className="h-4 w-4" /> : <Mail size={15} />}
            Claim and exchange contacts
          </Button>
        </form>
      )}

    </Dialog>

      <ChatSheet
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        post={post}
        token={claimerToken}
        fallbackName={form.displayName}
      />
    </>
  );
}
