import { useMatches } from 'react-router';

/**
 * Per-route shell options, set on a route's `handle` in App.tsx and read by
 * AppShell. The deepest route that says something wins, key by key, so a
 * parent can opt a whole branch out (as /messages does) and a child can
 * override it.
 *
 * - `nav: true` (default on app routes) mounts the left NavRail (and its TopBar
 *   sidebar toggle) when signed in. Signed-out visitors always get the rail-less
 *   TopBar frame across every route so landing → board/post/category has zero
 *   layout shift. Focused/utility routes opt out with `nav: false`.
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
 *   - `'bare'`: no frame at all; the page draws its own header and footer
 *     (the /teams marketing page). The app's providers (auth, claim, composer)
 *     still wrap it. Implies `nav: false` and no right rail.
 *   - `'site'`: a plain website header (brand, About · Terms · Privacy, Sign in or
 *     back to Publisense) and no nav rail or tab bar, for standalone pages
 *     people land on from a link (about and legal pages). Implies `nav: false`,
 *     no right rail and the narrow reading column.
 */
export type ShellWidth = 'narrow' | 'wide';
export type ShellChrome = 'app' | 'site' | 'bare';

export interface ShellHandle {
  nav?: boolean;
  rail?: boolean;
  width?: ShellWidth;
  chrome?: ShellChrome;
  fill?: boolean;
}

export interface ShellLayout {
  nav: boolean;
  rail: boolean;
  /** The content column: `narrow` is max-w-content, `wide` is max-w-wide. Always `narrow` with the rail. */
  width: ShellWidth;
  chrome: ShellChrome;
  /** One screen tall, no page scroll: the page scrolls its own panes. */
  fill: boolean;
}

/** `/`, `/categories` and `/c/:category`: wide discovery directory (NavRail when signed in, no right rail). */
export const EXPLORE_PAGE = { rail: false, width: 'wide' } as const satisfies ShellHandle;
/** `/admin` workspace: left NavRail (with AdminSections), no right rail, wide column. */
export const STAFF_PAGE = { rail: false, width: 'wide' } as const satisfies ShellHandle;
/** Narrow reading column with NavRail when signed in (Notifications). */
export const NO_RAIL_NARROW = { rail: false, width: 'narrow' } as const satisfies ShellHandle;
/** Board/hub management workspace: drawer-only NavRail, no right rail, wide column. */
export const MANAGE_PAGE = { nav: false, rail: false, width: 'wide' } as const satisfies ShellHandle;
/** Focused single-column app screens (Settings, 404): drawer-only NavRail, no right rail, narrow column. */
export const FOCUSED_PAGE = { nav: false, rail: false, width: 'narrow' } as const satisfies ShellHandle;
/** Messages workspace: one screen tall, full-width beside NavRail when signed in, no right rail. */
export const MESSAGES_PAGE = { rail: false, width: 'wide', fill: true } as const satisfies ShellHandle;
/** No app chrome: the page draws its own header and footer (/teams marketing page). */
export const MARKETING_PAGE = { chrome: 'bare', nav: false, rail: false, width: 'wide' } as const satisfies ShellHandle;
/** Website header instead of the app's chrome, reading-width column: about, legal, reset, unsubscribe. */
export const SITE_PAGE = { chrome: 'site', nav: false, rail: false, width: 'narrow' } as const satisfies ShellHandle;

export function shellLayoutFor(handles: unknown[]): ShellLayout {
  let nav = true;
  let rail = true;
  let width: ShellWidth | undefined;
  let chrome: ShellChrome = 'app';
  let fill = false;
  for (const h of handles) {
    if (!h || typeof h !== 'object') continue;
    const s = h as ShellHandle;
    if (typeof s.nav === 'boolean') nav = s.nav;
    if (typeof s.rail === 'boolean') rail = s.rail;
    if (s.width === 'narrow' || s.width === 'wide') width = s.width;
    if (s.chrome === 'app' || s.chrome === 'site' || s.chrome === 'bare') chrome = s.chrome;
    if (typeof s.fill === 'boolean') fill = s.fill;
  }
  if (chrome === 'bare') return { nav: false, rail: false, width: 'wide', chrome, fill: false };
  if (chrome === 'site') return { nav: false, rail: false, width: 'narrow', chrome, fill: false };
  if (rail) return { nav, rail, width: 'narrow', chrome, fill: false };
  return { nav, rail, width: width ?? 'wide', chrome, fill };
}

export function useShellLayout(): ShellLayout {
  return shellLayoutFor(useMatches().map((m) => m.handle));
}
