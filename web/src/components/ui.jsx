import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Moon, Sun, X } from 'lucide-react';

export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}

const VARIANTS = {
  primary: 'bg-ink text-paper hover:opacity-90 border border-transparent',
  accent: 'bg-ember text-white hover:brightness-105 border border-transparent',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-surface-2',
  ghost: 'bg-transparent text-ink-2 border border-transparent hover:bg-surface-2 hover:text-ink',
  quiet: 'bg-surface-2 text-ink border border-transparent hover:brightness-[0.98]'
};

const SIZES = {
  sm: 'h-9 px-3.5 text-[12.5px] gap-1.5 rounded-full',
  md: 'h-11 px-5 text-[13.5px] gap-2 rounded-full',
  lg: 'h-12 px-6 text-[14px] gap-2 rounded-full'
};

export function Button({ variant = 'primary', size = 'md', className, children, ...props }) {
  return (
    <button
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-200 active:scale-[0.975] disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...props }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:border-line-strong hover:text-ink',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Chip({ tone = 'neutral', className, children }) {
  const tones = {
    neutral: 'border-line bg-surface text-ink-2',
    ember: 'border-transparent bg-ember-soft text-ember',
    pine: 'border-transparent bg-pine-soft text-pine',
    ink: 'border-transparent bg-ink text-paper'
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[5px] text-[11.5px] font-medium leading-none',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Segmented({ options, value, onChange, size = 'md', className }) {
  return (
    <div
      role="tablist"
      className={cn('inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 p-1', className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative rounded-full font-medium transition-colors',
              size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-9 px-2 text-xs sm:px-4 sm:text-[12.5px]',
              active ? 'text-paper' : 'text-ink-2 hover:text-ink'
            )}
          >
            {active ? (
              <motion.span
                layoutId={`seg-${options.map((o) => o.value).join('')}`}
                className="absolute inset-0 rounded-full bg-ink"
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-1.5">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, hint, error, children, counter }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[12px] font-medium text-ink-2">{label}</span>
        {counter ? <span className="text-[11px] tabular-nums text-muted">{counter}</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-[11.5px] text-ember">{error}</span> : null}
      {!error && hint ? <span className="mt-1.5 block text-[11.5px] text-muted">{hint}</span> : null}
    </label>
  );
}

const INPUT =
  'w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] text-ink placeholder:text-muted/70 transition focus:border-line-strong focus:outline-none focus:ring-2';

export function TextInput({ className, invalid, ...props }) {
  return (
    <input
      className={cn(INPUT, invalid && 'border-ember/60', className)}
      style={{ '--tw-ring-color': 'var(--ring)' }}
      {...props}
    />
  );
}

export function TextArea({ className, invalid, ...props }) {
  return (
    <textarea
      className={cn(INPUT, 'resize-none leading-relaxed', invalid && 'border-ember/60', className)}
      style={{ '--tw-ring-color': 'var(--ring)' }}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn(INPUT, 'appearance-none pr-8', className)} {...props}>
      {children}
    </select>
  );
}

export function Skeleton({ className }) {
  return <div className={cn('skeleton rounded-xl', className)} />;
}

export function ScoreRing({ score, size = 62, label }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const tone = score >= 85 ? 'var(--ember)' : score >= 70 ? 'var(--ember-2)' : 'var(--line-strong)';
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--line)" strokeWidth="4" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - dash }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-display text-[19px] leading-none tabular-nums">{score}</span>
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  );
}

/** How much of a post's life is left: a thin bar that shortens as it ages. */
export function TimeMeter({ ratio, tone = 'var(--ember)' }) {
  return (
    <div className="h-[2px] w-full overflow-hidden bg-transparent">
      <motion.div
        className="h-full"
        style={{ background: tone }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(3, Math.min(100, ratio * 100))}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

function useModal(open, onClose) {
  const dialog = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open || !dialog.current) return;
    const panel = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => Array.from(panel.querySelectorAll(
      'button:enabled, a[href], input:enabled, textarea:enabled, select:enabled'
    )).filter(el => el.getClientRects().length);
    if (!panel.contains(previous)) controls()[0]?.focus({ preventScroll: true });
    function onKey(event) {
      if (event.key === 'Escape') close.current();
      if (event.key !== 'Tab') return;
      const elements = controls();
      const first = elements[0];
      const last = elements.at(-1);
      const active = document.activeElement;
      if (!panel.contains(active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (!panel.contains(previous)) previous?.focus({ preventScroll: true });
    };
  }, [open]);
  return dialog;
}

export function Sheet({ open, onClose, title, eyebrow, children, footer }) {
  const dialog = useModal(open, onClose);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/35 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="absolute right-0 top-0 flex h-full w-[min(560px,100%)] flex-col border-l border-line bg-paper shadow-2xl"
            initial={{ x: 30, opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 30, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              className="flex h-full flex-col"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } } }}
            >
              <motion.div
                variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start justify-between border-b hairline px-6 py-5"
              >
                <div>
                  {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
                  <h2 className="mt-1.5 font-display text-[24px] leading-tight">{title}</h2>
                </div>
                <IconButton label="Close" onClick={onClose}>
                  <X size={16} />
                </IconButton>
              </motion.div>
              <motion.div
                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 overflow-y-auto px-6 py-5"
              >
                {children}
              </motion.div>
              {footer ? (
                <motion.div
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="border-t hairline bg-surface px-6 py-4"
                >
                  {footer}
                </motion.div>
              ) : null}
            </motion.div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function Dialog({ open, onClose, title, children, width = 460 }) {
  const dialog = useModal(open, onClose);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            style={{ maxWidth: width }}
            className="relative max-h-[90dvh] w-full overflow-y-auto rounded-[22px] border border-line bg-paper shadow-2xl"
            initial={{ y: 16, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-start justify-between px-6 pb-2 pt-5">
              <h2 className="font-display text-[22px] leading-tight">{title}</h2>
              <IconButton label="Close" onClick={onClose}>
                <X size={16} />
              </IconButton>
            </div>
            <div className="px-6 pb-6">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (message, tone = 'info') => {
      const id = (seq.current += 1);
      setToasts((current) => [...current, { id, message, tone }]);
      setTimeout(() => dismiss(id), 5200);
    },
    [dismiss]
  );

  return { toasts, push, dismiss };
}

export function Toaster({ toasts, onDismiss }) {
  const icons = {
    success: <CheckCircle2 size={15} className="text-pine" />,
    error: <AlertCircle size={15} className="text-ember" />,
    info: <Info size={15} className="text-ink-2" />
  };
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className="pointer-events-auto flex items-start gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-[12.5px] text-ink shadow-lg"
          >
            <span className="mt-0.5">{icons[toast.tone] || icons.info}</span>
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button onClick={() => onDismiss(toast.id)} aria-label="Dismiss" className="text-muted hover:text-ink">
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ThemeToggle({ resolved, onToggle }) {
  return (
    <IconButton label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onToggle}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={resolved}
          initial={{ rotate: -40, opacity: 0, scale: 0.7 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          exit={{ rotate: 40, opacity: 0, scale: 0.7 }}
          transition={{ duration: 0.18 }}
          className="grid place-items-center"
        >
          {resolved === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </motion.span>
      </AnimatePresence>
    </IconButton>
  );
}
