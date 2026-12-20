import { motion } from 'framer-motion';
import { WaitingArt } from '../../components/Ornaments.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Lock, Send } from 'lucide-react';
import { Button, Sheet } from '../../components/ui.jsx';
import { api } from '../../lib/api.js';

function timeLabel(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/**
 * The handover thread. Real state: messages are written to the store and read
 * back by the other side, polled while the sheet is open.
 */
export default function ChatSheet({ open, onClose, post, token, fallbackName }) {
  const [state, setState] = useState({ status: 'loading', messages: [], role: null, thread: null, error: null });
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  const load = useCallback(
    async (signal) => {
      if (!post?.id || !token) return;
      try {
        const data = await api.thread(post.id, token, signal);
        setState((current) => ({ ...current, status: 'ready', ...data, error: null }));
      } catch (error) {
        if (error.name === 'AbortError') return;
        setState((current) => ({ ...current, status: 'error', error: error.message }));
      }
    },
    [post?.id, token]
  );

  useEffect(() => {
    if (!open) {
      setDraft('');
      setState({ status: 'loading', messages: [], role: null, thread: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    load(controller.signal);
    const timer = setInterval(() => load(), 4000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [open, load]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [state.messages.length, open]);

  const send = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await api.sendMessage(post.id, token, text);
      setDraft('');
      await load();
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    } finally {
      setSending(false);
    }
  };

  const names = state.post
    ? { owner: state.post.poster, claimer: state.post.claimer || 'Claimer' }
    : { owner: 'Poster', claimer: 'Claimer' };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={post ? `${post.kind === 'offer' ? 'Offer' : 'Request'} · ${post.itemLabel || post.item}` : 'Thread'}
      title="Handover chat"
      footer={
        state.role ? (
          <form onSubmit={send} className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message as ${names[state.role] || fallbackName || 'you'}…`}
              maxLength={600}
              aria-label="Message"
              className="h-11 flex-1 rounded-full border border-line bg-surface px-4 text-[13px] text-ink placeholder:text-muted/70 focus:border-line-strong focus:outline-none"
            />
            <Button type="submit" disabled={sending || !draft.trim()} className="!h-11 !w-11 !px-0" aria-label="Send">
              {sending ? <WaitingArt kind="snow" className="h-4 w-4" /> : <Send size={15} />}
            </Button>
          </form>
        ) : null
      }
    >
      <div
        ref={listRef}
        className={`flex min-h-[320px] flex-col gap-2.5 ${state.messages.length ? 'justify-end' : ''}`}
      >
        {state.status === 'loading' ? <p className="text-[12.5px] text-muted">Opening the thread…</p> : null}

        {state.status === 'error' ? (
          <p className="rounded-[14px] bg-ember-soft px-3 py-2 text-[12.5px] text-ember">{state.error}</p>
        ) : null}

        {state.status === 'ready' && !state.claimed ? (
          <div className="rounded-[16px] border border-line bg-surface p-4 text-[12.5px] leading-relaxed text-muted">
            <Lock size={13} className="mb-1.5 text-ink-2" />
            The thread opens once this offer is claimed. Then you and the other person can arrange the handover
            here, and both of you see the same messages.
          </div>
        ) : null}

        {state.status === 'ready' && state.claimed && state.messages.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-line p-4 text-[12.5px] leading-relaxed text-muted">
            Nothing said yet. Start with when and where to meet.
          </div>
        ) : null}

        {state.messages.map((message) => {
          const mine = message.author === state.role;
          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-[16px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  mine ? 'bg-ink text-paper' : 'border border-line bg-surface text-ink'
                }`}
              >
                <p
                  className={`mb-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                    mine ? 'text-paper/60' : 'text-muted'
                  }`}
                >
                  {names[message.author] || message.author} · {timeLabel(message.at)}
                </p>
                {message.text}
              </div>
            </motion.div>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        Reopen this chat from Yours on this browser. Agree on a public pickup spot before the post expires.
      </p>
    </Sheet>
  );
}
