import { Check, Copy, Mail, MessageSquare, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Dialog } from '../../components/ui.jsx';
import { boardUrl, contactActions, copyText, shareText } from '../../lib/contact.js';

/**
 * Shown right after a post goes live. Every button opens the person's own app
 * with the message written; the copy button is the only one that stays here.
 */
export default function ShareDialog({ open, post, onClose, onMatches }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  if (!post) return null;

  const url = post.kind === 'request' ? boardUrl().replace('#/board', `#/r/${post.id}`) : boardUrl();
  const text = shareText(post, url);
  const actions = contactActions('', { subject: 'Warmline', body: text });

  const copy = async () => {
    const ok = await copyText(text);
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onClose={onClose} title={post.kind === 'offer' ? 'Your offer is live' : 'Your request is live'}>
      <p className="text-[13px] leading-relaxed text-ink-2">
        Send it to the group chat that actually matters. Each button opens your own app with the post already
        written — nothing is sent from here.
      </p>

      <div className="mt-4 rounded-[14px] border border-line bg-surface p-3.5">
        <p className="eyebrow">The message</p>
        <p className="mt-2 break-words text-[12.5px] leading-relaxed text-ink-2">{text}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <a
          href={actions.find((a) => a.id === 'whatsapp')?.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-ink text-[12.5px] font-medium text-paper"
        >
          <MessageSquare size={14} /> WhatsApp
        </a>
        <a
          href={actions.find((a) => a.id === 'sms')?.href}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[12.5px] font-medium text-ink"
        >
          <Share2 size={14} /> Messages
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent('Warmline')}&body=${encodeURIComponent(text)}`}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[12.5px] font-medium text-ink"
        >
          <Mail size={14} /> Email
        </a>
        <button
          onClick={copy}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[12.5px] font-medium text-ink"
        >
          {copied ? <Check size={14} className="text-pine" /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy text'}
        </button>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
                  {post.kind === 'offer'
          ? 'Your first claimant can message you in Yours. Any optional contact you added is shared with them.'
          : 'This link opens your matches. Your contact details are left out of the message.'}
      </p>

      {post.kind === 'request' && <Button className="mt-4 w-full" onClick={onMatches}>See my matches</Button>}
      <Button className="mt-4 w-full" variant="secondary"  onClick={onClose}>
        Done
      </Button>
    </Dialog>
  );
}
