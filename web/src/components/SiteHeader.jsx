import { Plus, UserRound } from 'lucide-react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { useState } from 'react';
import { Button, ThemeToggle } from './ui.jsx';

const TABS = [
  { id: 'board', label: 'Board' },
  { id: 'matches', label: 'Matches' },
  { id: 'yours', label: 'Yours' }
];

export default function SiteHeader({ tab, onTab, onPost, theme, profile, onProfile, mineCount = 0 }) {
  const { scrollY } = useScroll();
  const [condensed, setCondensed] = useState(false);
  useMotionValueEvent(scrollY, 'change', (value) => setCondensed(value > 12));

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-paper/85 backdrop-blur-md transition-[box-shadow,border-color] duration-300 ${
        condensed ? 'border-line shadow-[0_10px_30px_-24px_rgba(0,0,0,0.5)]' : 'hairline border-transparent'
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1200px] items-center gap-2 px-4 lg:gap-6 transition-[height] duration-300 ease-out lg:px-8 ${
          condensed ? 'h-14' : 'h-16'
        }`}
      >
        <button onClick={() => onTab('home')} className="flex items-center gap-2" aria-label="Warmline home">
          <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-ember text-white">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 3c2.8 3.4 5 6.1 5 9.1a5 5 0 1 1-10 0C7 9.1 9.2 6.4 12 3z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[23px] tracking-tight">Warmline</span>
        </button>

        <nav className="hidden items-center gap-2 sm:flex">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative rounded-full px-3 py-1.5 text-[14px] font-medium transition-colors ${
                  active ? 'text-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {item.id === 'yours' && mineCount > 0 ? (
                  <span className="ml-1.5 rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] tabular-nums text-ink-2">
                    {mineCount}
                  </span>
                ) : null}
                {active ? (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-ember"
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={onProfile} aria-label="Your profile" className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm hover:border-ember">
            {profile.name ? <span className="font-semibold text-ember">{profile.name[0].toUpperCase()}</span> : <UserRound size={16} />}
            <span className="hidden max-w-24 truncate lg:block">{profile.name || 'Profile'}</span>
          </button>
          <ThemeToggle resolved={theme.resolved} onToggle={theme.toggle} />
          <Button size="sm" onClick={onPost} className="!hidden sm:!inline-flex">
            <Plus size={14} /> Post
          </Button>
        </div>
      </div>

      <nav className="flex items-center gap-1 border-t hairline px-4 py-2 sm:hidden">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTab(item.id)}
              className={`relative flex-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                active ? 'text-paper' : 'text-muted'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="nav-pill-mobile"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                />
              ) : null}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
        <button onClick={onPost} className="rounded-full bg-ember px-3 py-1.5 text-[12.5px] font-medium text-white">
          Post
        </button>
      </nav>
    </header>
  );
}
