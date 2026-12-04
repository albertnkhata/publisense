import { useMatches } from 'react-router';

/**
 * Per-route shell options, set on a route's `handle` in App.tsx and read by
 * AppShell. The deepest route that says something wins, key by key, so a
 * parent can opt a whole branch out (as /admin or /messages does) and a child
 * can opt back in.
 *
 * - `nav` controls the left NavRail (and its TopBar toggle):
 *   - `'always'` (default on app routes): Browse routes and /admin.
 *   - `'signedIn'`: shown only when signed in (Home `/`, where signed-out
 *     visitors see the full-width LandingPage without a sidebar).
 *   - `'none'`: focused/utility routes (Settings, Notifications, Manage,
 *     Messages, 404, and all `chrome: 'site'` pages).
 * - `rail: false` drops the right rail (boards cards, claim line).
 * - `width` sizes the content column when the right rail is off:
 *   - `'wide'` (the default without a rail) widens it to `max-w-wide`
 *     (1088px), for directory views (Home, Categories) and workspaces (/admin, Manage).
 *   - `'narrow'` keeps the reading column (`max-w-content`, 728px), centred
 *     for forms, lists, 404 and long text (Settings, Notifications, the legal pages).
 *   With the right rail on, the column is always `max-w-content` (728px); `width` is ignored.
 * - `fill: true` makes the page exactly one screen tall (no page scroll) and the
 *   full width, edge to edge (no column cap, no gutters): the page lays out its
 *   own scrolling panes, and anything at its foot stays at the foot of the
 *   screen. For Messages, whose composer sits at the bottom always.
 * - `chrome` picks the frame around the page:
 *   - `'app'` (the default): full-width TopBar, optional left NavRail, content
 *     column (plus RightRail when `rail: true`, or LandingFooter when `!rail && !fill`),
 *     and TabBar at sm.
 *   - `'site'`: a plain website header (brand, About · Terms · Privacy, Sign in or
 *     back to Publisense) and no nav rail or tab bar, for standalone pages
 *     people land on from a link (about and legal pages). Implies `nav: 'none'`,
 *     no right rail and the narrow reading column.
 */
export type ShellNav = 'always' | 'signedIn' | 'none';
export type ShellWidth = 'narrow' | 'wide';
export type ShellChrome = 'app' | 'site';

export interface ShellHandle {
  nav?: ShellNav;
  rail?: boolean;
  width?: ShellWidth;
  chrome?: ShellChrome;
  fill?: boolean;
}

export interface ShellLayout {
  nav: ShellNav;
  rail: boolean;
  /** The content column: `narrow` is max-w-content, `wide` is max-w-wide. Always `narrow` with the rail. */
  width: ShellWidth;
  chrome: ShellChrome;
  /** One screen tall, no page scroll: the page scrolls its own panes. */
  fill: boolean;
}

/** `/`: wide discovery directory with NavRail when signed in, rail-less LandingPage when signed out. */
export const HOME_PAGE = { nav: 'signedIn', rail: false, width: 'wide' } as const satisfies ShellHandle;
/** `/categories` and `/c/:category`: wide directory with NavRail, no right rail. */
export const EXPLORE_PAGE = { nav: 'always', rail: false, width: 'wide' } as const satisfies ShellHandle;
/** `/admin` workspace: NavRail (with AdminSections), no right rail, wide column. */
export const STAFF_PAGE = { nav: 'always', rail: false, width: 'wide' } as const satisfies ShellHandle;
/** Board/hub management workspace: no NavRail, no right rail, wide column. */
export const MANAGE_PAGE = { nav: 'none', rail: false, width: 'wide' } as const satisfies ShellHandle;
/** Focused single-column app screens (Settings, Notifications, 404): no NavRail, no right rail, narrow column. */
export const FOCUSED_PAGE = { nav: 'none', rail: false, width: 'narrow' } as const satisfies ShellHandle;
/** Messages workspace: one screen tall, full-width, no NavRail, no right rail. */
export const MESSAGES_PAGE = { nav: 'none', rail: false, width: 'wide', fill: true } as const satisfies ShellHandle;
/** Website header instead of the app's chrome, reading-width column: about, legal, reset, unsubscribe. */
export const SITE_PAGE = { chrome: 'site', nav: 'none', rail: false, width: 'narrow' } as const satisfies ShellHandle;

export function shellLayoutFor(handles: unknown[]): ShellLayout {
  let nav: ShellNav = 'always';
  let rail = true;
  let width: ShellWidth | undefined;
  let chrome: ShellChrome = 'app';
  let fill = false;
  for (const h of handles) {
    if (!h || typeof h !== 'object') continue;
    const s = h as ShellHandle;
    if (s.nav === 'always' || s.nav === 'signedIn' || s.nav === 'none') nav = s.nav;
    if (typeof s.rail === 'boolean') rail = s.rail;
    if (s.width === 'narrow' || s.width === 'wide') width = s.width;
    if (s.chrome === 'app' || s.chrome === 'site') chrome = s.chrome;
    if (typeof s.fill === 'boolean') fill = s.fill;
  }
  if (chrome === 'site') return { nav: 'none', rail: false, width: 'narrow', chrome, fill: false };
  if (rail) return { nav, rail, width: 'narrow', chrome, fill: false };
  return { nav, rail, width: width ?? 'wide', chrome, fill };
}

export function useShellLayout(): ShellLayout {
  return shellLayoutFor(useMatches().map((m) => m.handle));
}
