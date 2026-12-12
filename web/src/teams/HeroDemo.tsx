import { useEffect, useRef, useState } from 'react';
import { cx } from '../lib/cx';
import { Icon, StatusPill, TeamPill, TypePill, VerifiedBadge, type PostStatus } from '../ui';
import { useInView, usePageVisible, useReducedMotion } from './motion';

/*
 * Hero showpiece (effects 1 and 2): one 8 s timeline drives both the typed
 * search and the post card, so they stay in sync. Purely illustrative, so the
 * whole thing is aria-hidden and a visible caption says it is a sample.
 *
 *   0.15–1.35 s  "Example app…" is typed, caret blinking
 *   1.6 s        dropdown: "Example app · board already live"
 *   2.4 s        Under review → Planned
 *   3.6 s        → In progress, votes start ticking 231 → 248
 *   5.2 s        → Shipped, vote count bounces
 *   5.9 s        "Team replied" bubble springs in
 *   7.3 s        crossfade out, then reset at 8 s
 */

const LOOP_MS = 8000;
const TICK_MS = 100;
const QUERY = 'Example app…';
const VOTES_FROM = 231;
const VOTES_TO = 248;
/** The settled frame shown under reduced motion: Shipped, 248 votes, reply in. */
const STATIC_T = 6600;

export function statusAt(t: number): PostStatus {
  if (t >= 5200) return 'shipped';
  if (t >= 3600) return 'in_progress';
  if (t >= 2400) return 'planned';
  return 'under_review';
}

export function votesAt(t: number): number {
  if (t < 3600) return VOTES_FROM;
  if (t >= 5200) return VOTES_TO;
  return VOTES_FROM + Math.floor(((t - 3600) / 1600) * (VOTES_TO - VOTES_FROM));
}

function typedAt(t: number): string {
  const n = Math.max(0, Math.min(QUERY.length, Math.floor((t - 150) / 100) + 1));
  return QUERY.slice(0, n);
}

function useTimeline(running: boolean, reduced: boolean): number {
  const [t, setT] = useState(reduced ? STATIC_T : 0);
  useEffect(() => {
    if (reduced) {
      setT(STATIC_T);
      return;
    }
    if (!running) return;
    const id = window.setInterval(() => setT((v) => (v + TICK_MS) % LOOP_MS), TICK_MS);
    return () => window.clearInterval(id);
  }, [running, reduced]);
  return t;
}

export function HeroDemo() {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref);
  const visible = usePageVisible();
  const t = useTimeline(inView && visible, reduced);

  const status = statusAt(t);
  const votes = votesAt(t);
  const shipped = status === 'shipped';
  const typed = typedAt(t);
  const dropdown = t >= 1600;
  const replied = t >= 5900;
  const resetting = !reduced && t >= 7300;

  return (
    <figure className="m-0 flex w-full flex-col items-center gap-3">
      <div ref={ref} aria-hidden="true" className={cx('tm-demo flex w-full max-w-dialog-lg flex-col gap-4 text-left', resetting && 'is-resetting', !inView && 'tm-paused')}>
        {/* 2. typing search */}
        <div className="relative w-full">
          <div className="flex h-hero-bar items-center gap-3 rounded-pill border border-line-strong bg-card px-5 text-md text-ink shadow-elevated">
            <Icon name="search" size={18} className="text-ink-muted" />
            <span className="min-w-0 flex-1 truncate">
              {typed || <span className="text-ink-muted">Search for your product</span>}
              {!reduced ? <span className="tm-caret" /> : null}
            </span>
          </div>
          <div className={cx('tm-pop absolute top-full right-0 left-0 z-10 mt-2', dropdown && 'is-on')}>
            <div className="flex items-center gap-3 rounded-lg border border-line bg-card px-4 py-3 text-base shadow-overlay">
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-subtle text-sm font-bold text-ink-secondary">E</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">
                Example app <span className="font-normal text-ink-muted">· board already live</span>
              </span>
              <Icon name="arrow-up-right" size={16} className="text-ink-muted" />
            </div>
          </div>
        </div>

        {/* 1. post card stepping through statuses */}
        <div className="tm-demo-card mt-10 rounded-lg border border-line bg-card p-5 text-left">
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-subtle text-xs font-bold text-ink-secondary">E</span>
            <span className="font-semibold text-ink-secondary">Example app</span>
            <VerifiedBadge size="sm" decorative />
            <span className="ml-auto">
              <TypePill type="feature" />
            </span>
          </div>
          <div className="mt-3 flex gap-4">
            <div className="flex w-gutter shrink-0 flex-col items-center gap-1 rounded-md border border-line py-2 text-ink-secondary">
              <Icon name="arrow-up" size={14} />
              <span key={shipped ? 'done' : 'ticking'} className={cx('font-mono text-sm font-semibold tabular-nums text-ink', shipped && !reduced && 'tm-bounce')}>
                {votes}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-md font-semibold text-ink">Offline mode for the mobile app</p>
              <p className="m-0 mt-1 text-sm text-ink-muted">Posted by a user · upvoters are notified on every status change</p>
              <div className="mt-3">
                <span key={status} className={reduced ? undefined : 'tm-swap inline-flex'}>
                  <StatusPill status={status} />
                </span>
              </div>
            </div>
          </div>
          <div className={cx('tm-spring mt-4 flex gap-3 rounded-md border border-line bg-subtle p-3', replied && 'is-on')}>
            <span className="grid size-6 shrink-0 place-items-center rounded-sm bg-brand text-xs font-bold text-on-brand">E</span>
            <div className="min-w-0 text-sm">
              <span className="flex items-center gap-2 font-semibold text-ink">
                Team replied <TeamPill />
              </span>
              <span className="text-ink-secondary">Shipped in today's release. Thanks to everyone who asked.</span>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="text-xs text-ink-muted">Illustration · sample board</figcaption>
    </figure>
  );
}
