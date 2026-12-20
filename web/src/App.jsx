import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, Plus, RefreshCw } from 'lucide-react';
import { MotionConfig, motion } from 'framer-motion';
import ProfileDialog from './components/ProfileDialog.jsx';
import { readProfile, saveProfile, mergeEntries } from './lib/storage.js';
import SiteHeader from './components/SiteHeader.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import { EdgeScene, SectionMark, SnowRidge } from './components/Ornaments.jsx';
import { Button, Segmented, Toaster, useToasts } from './components/ui.jsx';
import FilterBar from './features/board/FilterBar.jsx';
import BoardView from './features/board/BoardView.jsx';
import { useBoard } from './features/board/useBoard.js';
import MatchView from './features/match/MatchView.jsx';
import OwnedView from './features/mine/OwnedView.jsx';
import PostSheet from './features/post/PostSheet.jsx';
import ClaimDialog from './features/claim/ClaimDialog.jsx';
import ShareDialog from './features/share/ShareDialog.jsx';
import { LiveStrip } from './features/live/LiveConditions.jsx';
import { useLive } from './features/live/useLive.js';
import { useTheme } from './lib/theme.js';
import { useRouter } from './lib/router.js';
import { api } from './lib/api.js';
import { addMine, readMine, readZone, removeMine, writeZone } from './lib/storage.js';

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'closest', label: 'Closest' },
  { value: 'ending', label: 'Ending soon' },
  { value: 'warmth', label: 'Warmest first' }
];

const DEFAULT_FILTERS = {
  kind: 'all',
  customOnly: false, landmark: '',
  item: 'all',
  zone: readZone() || 'library',
  radiusKm: 3.5,
  q: '',
  sort: 'newest'
};

const REVEAL = {
  initial: { opacity: 0, y: 8 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '140px' },
  transition: { duration: 0.28 }
};

function Eyebrow({ mark, children }) {
  return (
    <p className="eyebrow flex items-center gap-2">
      <SectionMark kind={mark} className="h-[19px] w-[19px] shrink-0 opacity-80" />
      {children}
    </p>
  );
}

const scrollToSection = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
};

export default function App() {
  const theme = useTheme();
  const { toasts, push, dismiss } = useToasts();
  const live = useLive();
  const { route, param, navigate } = useRouter();

  const [meta, setMeta] = useState(null);
  const [metaState, setMetaState] = useState({ status: 'loading', error: null });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [mine, setMine] = useState(readMine);
  const [profile, setProfile] = useState(readProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const rename = name => setProfile(saveProfile({ ...profile, name: name.trim() }));
  useEffect(() => {
    let active = true;
    const sync = () => api.profile(profile.key).then(({ entries }) => {
      if (!active) return;
      const merged = mergeEntries(entries);
      if (merged) setMine(merged);
    }).catch(() => {}); // Local keys remain usable offline.
    const changed = e => {
      if (e.key === 'warmline.mine.v1') setMine(readMine());
      if (e.key === 'warmline.profile.v1') {
        if (readProfile().key !== profile.key) window.location.reload();
        else setProfile(readProfile());
      }
    };
    sync();
    window.addEventListener('focus', sync);
    window.addEventListener('storage', changed);
    return () => {
      active = false;
      window.removeEventListener('focus', sync);
      window.removeEventListener('storage', changed);
    };
  }, [profile.key]);
  const [requests, setRequests] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [handoverRefresh, setHandoverRefresh] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [claimTarget, setClaimTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [sharePost, setSharePost] = useState(null);

  const board = useBoard(filters, { enabled: Boolean(meta), refreshKey });

  const loadMeta = useCallback(() => {
    setMetaState({ status: 'loading', error: null });
    api
      .meta()
      .then((data) => {
        setMeta(data);
        setMetaState({ status: 'ready', error: null });
        setFilters((current) =>
          current.zone && data.zones.some((zone) => zone.id === current.zone)
            ? current
            : { ...current, zone: data.zones[0].id }
        );
      })
      .catch((error) => setMetaState({ status: 'error', error: error.message }));
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  // The match picker needs every open request, not the filtered board slice.
  useEffect(() => {
    if (!meta) return undefined;
    let cancelled = false;
    api
      .board({ kind: 'request', item: 'all', zone: filters.zone, radiusKm: 3.5, q: '', sort: 'newest' })
      .then((data) => !cancelled && setRequests(data.posts))
      .catch(() => !cancelled && setRequests([]));
    return () => {
      cancelled = true;
    };
  }, [meta, refreshKey, filters.zone]);

  useEffect(() => {
    const refresh = () => setRefreshKey((key) => key + 1);
    window.addEventListener('focus', refresh);
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 90000);
    return () => {
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, []);

  // Let the board finish laying out before following a shared request link.
  const ready = board.status === 'ready';
  useEffect(() => {
    if (!ready || !window.location.hash) return;
    const frame = requestAnimationFrame(() => scrollToSection(route));
    return () => cancelAnimationFrame(frame);
  }, [route, param, ready]);

  const updateFilters = (patch) => {
    setFilters((current) => {
      const next = { ...current, ...patch };
      if (patch.zone && patch.zone !== current.zone) writeZone(patch.zone);
      return next;
    });
  };

  const hasFilters =
    filters.customOnly || filters.kind !== 'all' || filters.item !== 'all' || filters.q.trim() !== '' || filters.radiusKm < 3.4;

  const mineIds = useMemo(() => mine.map((entry) => entry.id), [mine]);
  const zoneLabel = meta?.zones?.find((zone) => zone.id === filters.zone)?.label || 'Campus';
  const stats = board.stats || { offers: 0, requests: 0 };

  const selectRequest = useCallback((id, options) => navigate('matches', id, options), [navigate]);

  const createPost = async (payload) => {
    setSubmitting(true);
    try {
      const data = await api.create({ ...payload, profileKey: profile.key });
      rename(data.post.displayName);
      if (!data.synced) push('Keep this browser open. Profile backup failed.', 'error');
      setMine(
        addMine({
          id: data.post.id,
          token: data.ownerToken,
          kind: data.post.kind,
          item: data.post.item,
          itemLabel: data.post.itemLabel,
          createdAt: data.post.createdAt
        })
      );
      setSheetOpen(false);
      setSharePost(data.post);
      push(
        data.post.kind === 'offer'
          ? 'Offer is live. The first claim takes it off the board.'
          : 'Request is live. Open Matches to see who can help.',
        'success'
      );
      setRefreshKey((key) => key + 1);
      return { ok: true };
    } catch (error) {
      if (error.data?.errors) return { ok: false, errors: error.data.errors };
      push(error.message, 'error');
      return { ok: false };
    } finally {
      setSubmitting(false);
    }
  };

  const claimPost = async (id, payload) => {
    setClaiming(true);
    try {
      const data = await api.claim(id, { ...payload, profileKey: profile.key });
      rename(data.handoff.you.displayName);
      if (!data.synced) push('This claim is saved only in this browser.', 'error');
      setRefreshKey((key) => key + 1);
      setMine(addMine({ id, token: data.claimerToken, role: 'claimer', kind: 'offer', item: data.post.item, itemLabel: data.post.itemLabel,
        zoneLabel: data.post.zoneLabel, displayName: data.handoff.poster.displayName }));
      return { ok: true, handoff: data.handoff, claimerToken: data.claimerToken };
    } catch (error) {
      if (error.data?.errors) return { ok: false, errors: error.data.errors };
      if ([404, 409, 410].includes(error.status)) {
        setClaimTarget(null);
        setRefreshKey(key => key + 1);
      }
      push(error.message, 'error');
      return { ok: false };
    } finally {
      setClaiming(false);
    }
  };

  const resolvePost = async (id, token) => {
    try {
      const result = await api.resolve(id, token);
      if (result.completed) {
        push('Pickup complete. Your chat is saved in Yours.', 'success');
        setRefreshKey(key => key + 1);
        return;
      }
      if (param === id) navigate('yours');
      push('Marked as found. It is off the board.', 'success');
      setRefreshKey((key) => key + 1);
    } catch (error) {
      push(error.message, 'error');
    }
  };

  const startMatch = (post) => {
    if (param === post.id) scrollToSection('matches');
    else navigate('matches', post.id);
  };

  if (metaState.status === 'error') {
    return (
      <div className="relative z-10 grid min-h-screen place-items-center px-6">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full bg-ember-soft text-ember">
            <AlertTriangle size={18} />
          </div>
          <h1 className="font-display text-[22px]">The board is not reachable</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{metaState.error}</p>
          <Button className="mt-5" variant="secondary" onClick={loadMeta}>
            <RefreshCw size={14} /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grain" aria-hidden="true" />
      <EdgeScene side="left" />
      <EdgeScene side="right" />
      <div className="relative z-10 min-h-screen">
        <SiteHeader
          profile={profile}
          onProfile={() => setProfileOpen(true)}
          tab={route}
          onTab={(id) => {
            if (id === 'yours') setHandoverRefresh(n => n + 1);
            if (id === 'home') {
              navigate('board', null, { home: true });
              window.scrollTo({ top: 0, behavior: 'auto' });
            } else {
              navigate(id);
              scrollToSection(id);
            }
          }}
          onPost={() => setSheetOpen(true)}
          theme={theme}
          mineCount={mine.length}
        />

        <main>
          <section id="top" className="relative overflow-hidden">
            <div className="mx-auto max-w-[1200px] px-5 pt-8 lg:px-8 lg:pt-20">
              <div className="grid items-center gap-9 md:grid-cols-[1fr_1.04fr] lg:gap-16">
                <div>
                  <Eyebrow mark="live">Warmline · Campus exchange</Eyebrow>
                  <h1 className="mt-5 text-balance font-display text-[clamp(36px,4.55vw,62px)] leading-[1.06] tracking-[-0.035em]">
                    Share winter essentials <em className="whitespace-nowrap text-ember">on campus.</em>
                  </h1>
                  <p className="mt-5 max-w-[43ch] text-[16px] leading-relaxed text-ink-2">
                    Have a spare blanket or need a jacket? Warmline connects students who can help each other and gives them a private place to plan pickup.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Button variant="accent" className="max-sm:!px-3" onClick={() => setSheetOpen(true)}><Plus size={16} /> New post</Button>
                    <Button variant="secondary" className="max-sm:!px-3" onClick={() => scrollToSection('board')}>
                      Browse board <ArrowDown size={15} />
                    </Button>
                  </div>
                </div>
                <div className="hero-plate-frame relative overflow-hidden rounded-[22px] border hairline shadow-[var(--shadow-lift)]">
                  <img src="/img/hero-scene.svg" alt="A student in a red hat among snow-covered cabins"
                    className="hero-plate block aspect-video w-full select-none object-cover md:aspect-[1.55]" draggable="false" />
                  <span aria-hidden="true" className="hero-plate-vignette pointer-events-none absolute inset-0 rounded-[22px]" />
                </div>
              </div>
              <LiveStrip live={live.data} stats={stats} filtered={hasFilters} className="mt-12 lg:mt-16" />
            </div>
          </section>

          <section aria-labelledby="how-title" className="mx-auto max-w-[1200px] px-5 pt-14 lg:px-8 lg:pt-20">
            <h2 id="how-title" className="font-display text-[clamp(28px,3.2vw,40px)] leading-tight tracking-tight">How Warmline works</h2>
            <ol className="mt-8 grid gap-7 md:grid-cols-3 lg:gap-12">
              {[
                ['Offer or ask', 'Choose New post to share a spare item or request one. Pick a campus zone or add a public landmark.'],
                ['Find a match', 'Browse offers or open Matches from your request. Claim an offer to reserve it and start a private chat.'],
                ['Meet for pickup', 'Both students open Yours → Pickups to agree on a time and place. Confirm pickup after the exchange.']
              ].map(([title, text], i) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ember/40 font-display text-lg text-ember">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-[21px]">{title}</h3>
                    <p className="mt-2 max-w-[38ch] text-sm leading-6 text-ink-2">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="board" className="mx-auto max-w-[1200px] scroll-mt-10 px-5 pt-20 lg:px-8 lg:pt-28">
            <motion.div {...REVEAL}>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <Eyebrow mark="board">The board</Eyebrow>
                  <h2 className="mt-1.5 font-display text-[clamp(28px,3.2vw,40px)] leading-tight tracking-[-0.015em]">
                    Around campus
                  </h2>
                  <p className="mt-1.5 text-[13px] text-muted">
                    {filters.customOnly ? 'Custom landmarks' : `Within ${filters.radiusKm} km of ${zoneLabel}`} · {stats.offers} offers, {stats.requests} requests
                  </p>
                </div>
                <div className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0">
                  <span className="hidden shrink-0 text-[11.5px] text-muted sm:inline">Sort</span>
                  <Segmented
                    options={SORTS}
                    value={filters.sort}
                    onChange={(sort) => updateFilters({ sort })}
                    size="sm"
                    className="shrink-0 whitespace-nowrap"
                  />
                </div>
              </div>

              <FilterBar
                meta={meta}
                filters={filters}
                onChange={updateFilters}
                dirty={hasFilters}
                count={board.posts.length}
                onReset={() => updateFilters({ kind: 'all', item: 'all', q: '', customOnly: false, landmark: '', radiusKm: 3.5 })}
              />

              <div className="mt-10">
                <BoardView
                  state={board}
                  meta={meta}
                  mineIds={mineIds}
                  onClaim={setClaimTarget}
                  onMatch={startMatch}
                  onRetry={() => setRefreshKey((key) => key + 1)}
                  onPost={() => setSheetOpen(true)}
                  hasFilters={hasFilters}
                  sort={filters.sort}
                />
              </div>
            </motion.div>
          </section>

          <SnowRidge className="mt-16" />
          <section id="matches" className="mx-auto max-w-[1200px] scroll-mt-28 px-5 pt-10 lg:px-8">
            <motion.div {...REVEAL}>
              <div className="mb-7 max-w-2xl">
                <Eyebrow mark="match">Matches</Eyebrow>
                <h2 className="mt-2 font-display text-[clamp(28px,3.2vw,40px)] leading-tight tracking-[-0.015em]">
                  Find a match
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
                  Choose a request to compare nearby offers. Each score shows how the item, distance, age and current weather affect the match.
                </p>
              </div>
              <MatchView
                requests={requests}
                selectedId={param}
                onSelect={selectRequest} mineIds={mineIds}
                onClaim={setClaimTarget}
                onPost={() => setSheetOpen(true)}
                meta={meta}
                live={live.data}
              />
            </motion.div>
          </section>

          <SnowRidge className="mt-14" />
          <section id="yours" className="mx-auto max-w-[1200px] scroll-mt-28 px-5 pb-16 pt-10 lg:px-8">
            <motion.div {...REVEAL}>
              <div className="mb-7 max-w-2xl">
                <Eyebrow mark="yours">Your posts</Eyebrow>
                <h2 className="mt-2 font-display text-[clamp(28px,3.2vw,40px)] leading-tight tracking-[-0.015em]">
                  Your handovers
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
                  You can give and receive on one profile. Claim an offer to start a private chat, then confirm pickup here.
                </p>
              </div>
              <OwnedView
                mine={mine}
                onMatch={startMatch}
                onProfile={() => setProfileOpen(true)}
                profile={profile}
                onPost={() => setSheetOpen(true)}
                onResolve={resolvePost}
                onRemove={(id) => setMine(removeMine(id))}
                refreshKey={refreshKey + handoverRefresh}
              />
            </motion.div>
          </section>
        </main>

        <SiteFooter live={live.data} />

        <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} profile={profile} rename={rename} mine={mine} />
        <PostSheet
          defaultName={profile.name}
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          meta={meta}
          defaultZone={filters.zone}
          defaultLandmark={filters.customOnly ? filters.landmark : null}
          onCreate={createPost}
          submitting={submitting}
        />

        <ShareDialog onMatches={() => { startMatch(sharePost); setSharePost(null); }} open={Boolean(sharePost)} post={sharePost} onClose={() => setSharePost(null)} />

        <ClaimDialog
          defaultName={profile.name}
          onYours={() => { setHandoverRefresh(n => n + 1); setClaimTarget(null); navigate('yours'); scrollToSection('yours'); }}
          open={Boolean(claimTarget)}
          post={claimTarget}
          onClose={() => setClaimTarget(null)}
          onClaim={claimPost}
          submitting={claiming}
        />

        <Toaster toasts={toasts} onDismiss={dismiss} />
      </div>
    </MotionConfig>
  );
}
