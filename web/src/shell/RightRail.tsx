import { Link, useLocation } from 'react-router';
import { compactCount, hasSupabaseConfig, isLive, logoSrc, shortAge, useBoards, useHubs, useTrending, type Board } from '../api';
import { BoardAvatar, Card, SkeletonBlock } from '../ui';
import { useClaim } from '../claim/ClaimDialog';
import { LegalLinks } from './LegalLinks';
import { trendingTitle } from '../lib/trendingCopy';

/**
 * Right rail above lg: the boards cards and the claim line.
 * Terms · Privacy sit at the foot of the right rail.
 * Two boards cards, each saying what its ordering is (#156): "Trending this
 * week" (boards with new posts this week, most first, with that count), shown
 * only when there is activity, and "Recently added" (newest boards, with their
 * age), leaving out any board already in Trending.
 */
export function RightRail() {
  return (
    <aside aria-label="Sidebar" className="sticky top-rail-top flex w-rail shrink-0 flex-col gap-4 self-start max-lg:hidden">
      {hasSupabaseConfig ? (
        <RailBoards />
      ) : (
        <Card padding="md">
          <RailEmpty />
        </Card>
      )}
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <ClaimLine />
        <LegalLinks inline />
      </div>
    </aside>
  );
}

/** Mockup .claim-line: opens the claim flow on the board or hub being viewed, else the product picker. */
export function ClaimLine() {
  const { openClaim } = useClaim();
  const location = useLocation();
  const boards = useBoards();
  const hubs = useHubs();
  const boardSlug = /^\/b\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1];
  const hubSlug = /^\/h\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1];
  const hereBoard = boardSlug ? boards.data?.find((b) => b.slug === boardSlug) : undefined;
  const hereHub = hubSlug ? hubs.data?.find((h) => h.slug === hubSlug) : undefined;

  const handleClaim = () => {
    if (hereBoard && !hereBoard.claimed_at) {
      openClaim({ board: hereBoard.slug });
    } else if (hereHub && !hereHub.claimed_at) {
      openClaim({ hub: hereHub.slug });
    } else {
      openClaim();
    }
  };

  // Contextual copy while the current hub or board can still be claimed; otherwise the generic picker line.
  const hubOpen = Boolean(hereHub && !hereHub.claimed_at);
  const boardOpen = Boolean(hereBoard && !hereBoard.claimed_at);
  const promptText = hubOpen ? 'Building these products?' : boardOpen ? 'Building this product?' : 'Building a product?';
  const actionText = hubOpen ? 'Claim this hub' : boardOpen ? 'Claim it' : 'Claim your board';

  return (
    <p className="m-0 px-2 text-sm text-ink-muted">
      {promptText}{' '}
      <button
        type="button"
        onClick={handleClaim}
        className="border-0 bg-transparent p-0 font-semibold text-ink-secondary underline decoration-line-strong underline-offset-3 hover:text-brand hover:decoration-current"
      >
        {actionText}
      </button>
    </p>
  );
}

// The activity card's heading is trendingTitle(count): one or two rows are not a ranking.
export const RAIL = { recent: 'Recently added', empty: 'Products', emptyText: 'Products with new posts this week will show here.' };

function RailHeading({ children }: { children: string }) {
  return <h2 className="mt-0 mb-3 text-sm font-bold text-ink">{children}</h2>;
}

function RailEmpty() {
  return (
    <>
      <RailHeading>{RAIL.empty}</RailHeading>
      <p className="m-0 text-sm text-ink-muted">{RAIL.emptyText}</p>
    </>
  );
}

export function RailBoards() {
  const boards = useBoards();
  const trending = useTrending(boards.data, 5);
  if (boards.isPending || (boards.isSuccess && boards.data.length > 0 && trending.isPending)) {
    return (
      <Card padding="md">
        <div className="flex flex-col gap-3" role="status" aria-label="Loading products" aria-busy="true">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="h-4 w-3/4" />
          <SkeletonBlock className="h-4 w-2/3" />
        </div>
      </Card>
    );
  }
  const live = (boards.data ?? []).filter(isLive);
  const hot = trending.data ?? [];
  const fallback =
    hot.length === 0
      ? live
          .filter((b) => b.post_count > 0 || b.follower_count > 0)
          .slice()
          .sort((a, b) => b.post_count - a.post_count || b.follower_count - a.follower_count || a.name.localeCompare(b.name))
          .slice(0, 5)
      : [];
  const shownIds = new Set((hot.length ? hot : fallback).map((b) => b.id));
  const newest = live
    .filter((b) => !shownIds.has(b.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);
  if (hot.length === 0 && fallback.length === 0 && newest.length === 0) {
    return (
      <Card padding="md">
        <RailEmpty />
      </Card>
    );
  }
  return (
    <>
      {hot.length ? (
        <Card padding="md">
          <RailHeading>{trendingTitle(hot.length)}</RailHeading>
          <RailList
            label="Products with new posts this week"
            boards={hot}
            meta={(b) => {
              const n = (b as Board & { recent: number }).recent;
              return { text: `${compactCount(n)} new`, title: `${n} new ${n === 1 ? 'post' : 'posts'} this week` };
            }}
          />
        </Card>
      ) : fallback.length ? (
        <Card padding="md">
          <RailHeading>Most active</RailHeading>
          <RailList
            label="Most active products"
            boards={fallback}
            meta={(b) =>
              b.post_count > 0
                ? { text: `${compactCount(b.post_count)} ${b.post_count === 1 ? 'post' : 'posts'}`, title: `${b.post_count} ${b.post_count === 1 ? 'post' : 'posts'}` }
                : { text: `${compactCount(b.follower_count)} ${b.follower_count === 1 ? 'follower' : 'followers'}`, title: `${b.follower_count} ${b.follower_count === 1 ? 'follower' : 'followers'}` }
            }
          />
        </Card>
      ) : null}
      {newest.length ? (
        <Card padding="md">
          <RailHeading>{RAIL.recent}</RailHeading>
          <RailList label="Recently added products" boards={newest} meta={(b) => ({ text: shortAge(b.created_at), title: `Added ${new Date(b.created_at).toLocaleDateString()}` })} />
        </Card>
      ) : null}
    </>
  );
}

function RailList({ label, boards, meta }: { label: string; boards: Board[]; meta: (b: Board) => { text: string; title: string } }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0" aria-label={label}>
      {boards.map((b) => {
        const m = meta(b);
        return (
          <li key={b.id}>
            <Link to={`/b/${b.slug}`} className="-mx-2 flex items-center gap-3 rounded-sm px-2 py-2 text-base font-medium text-ink no-underline hover:bg-subtle">
              <BoardAvatar name={b.name} color={b.color} logoSrc={logoSrc(b)} size="sm" decorative />
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              <span title={m.title} className="font-mono text-xs text-ink-muted tabular-nums">
                {m.text}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
