import { useCallback, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { recordEvent } from '../api/analytics';
import { cx } from '../lib/cx';
import { AuthProvider } from './auth';
import { AuthLinkErrorWatcher } from './AuthLinkErrorWatcher';
import { RecoveryWatcher } from './RecoveryWatcher';
import { HandleTakenNotice } from './HandleTakenNotice';
import { OnboardingDialog } from './OnboardingDialog';
import { PwaWatcher } from './PwaWatcher';
import { useTheme } from '../lib/ThemeProvider';
import { MQ, useMediaQuery } from '../lib/useMediaQuery';
import { useShortcut } from '../lib/useShortcut';
import { useViewer } from '../lib/viewer';
import { ClaimProvider } from '../claim/ClaimDialog';
import { LandingFooter } from '../pages/LandingPage';
import { ComposerProvider } from './composer';
import { AddProductHost, AddProductProvider } from '../products/AddProductDialog';
import { NavRail } from './NavRail';
import { RightRail } from './RightRail';
import { SiteFooter, SiteHeader } from './SiteHeader';
import { TabBar } from './TabBar';
import { TopBar } from './TopBar';
import { useShellLayout } from './layout';

/**
 * AppShell (FOUNDATION §5): TopBar · optional NavRail · content ·
 * RightRail (above lg) · TabBar (sm).
 *
 * A route configures its shell via `handle` (see shell/layout.ts):
 * - `nav` (default true) docks the left NavRail at xl+ when signed in; below xl,
 *   on `nav: false` routes, or when signed out, the rail is not docked and the
 *   body widens from 728/1088px to 832/1200px (832 + 48 gap + 320 rail = 1200px).
 * - `rail: false` drops the right rail; column is wide or narrow.
 * - `fill: true` creates a one-screen-tall edge-to-edge workspace (Messages).
 * - `chrome: 'site'` swaps app chrome for SiteHeader and SiteFooter.
 */
export function AppShell() {
  const { toggle } = useTheme();
  const onTheme = useCallback(() => toggle(), [toggle]);
  useShortcut('d', onTheme, { ctrl: true });
  const { pathname } = useLocation();
  const { viewer } = useViewer();
  const { nav, rail, width, chrome, fill } = useShellLayout();
  const belowXl = useMediaQuery(MQ.xl);
  const signedIn = Boolean(viewer);
  const dockedNav = signedIn && nav && !belowXl;

  useEffect(() => {
    // Board pages (/b/:slug) log their own page_view with boardId once the board loads;
    // staff /admin pages are excluded from public traffic counts.
    if (pathname.startsWith('/admin') || pathname.startsWith('/b/')) return;
    recordEvent('page_view', { path: pathname });
  }, [pathname]);

  return (
    <AuthProvider>
    <AddProductProvider>
    <ComposerProvider>
    <ClaimProvider>
      <RecoveryWatcher />
      <AuthLinkErrorWatcher />
      <HandleTakenNotice />
      <OnboardingDialog />
      <PwaWatcher />
      <AddProductHost />
      <a
        href="#main"
        className="sr-only z-80 rounded-md bg-card px-3 py-2 text-sm font-semibold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {chrome === 'site' ? (
        <div className="flex min-h-dvh flex-col bg-page text-ink">
          <SiteHeader />
          <div className="mx-auto flex w-full flex-1 justify-center px-7 pt-8 pb-9 max-sm:px-3 max-sm:pt-5">
            <main id="main" tabIndex={-1} className="w-full max-w-content min-w-0 outline-none">
              <Outlet />
            </main>
          </div>
          <SiteFooter />
        </div>
      ) : (
        <div className={cx('flex flex-col bg-page text-ink', fill ? 'h-dvh overflow-hidden' : 'min-h-dvh')}>
          <TopBar showNavToggle={signedIn} drawerOnly={!nav} />
          <div className={cx('flex min-w-0 flex-1', fill && 'min-h-0')}>
            {signedIn ? <NavRail drawerOnly={!nav} /> : null}
            <div className={cx('flex min-w-0 flex-1 flex-col', fill && 'min-h-0')}>
              <div
                className={cx(
                  'mx-auto flex w-full flex-1 justify-center',
                  fill
                    ? 'min-h-0 max-sm:pb-tabbar'
                    : dockedNav
                      ? 'gap-rail-gap px-6 pt-5 pb-10 max-sm:px-3 max-sm:pt-4 max-sm:pb-10'
                      : 'gap-9 px-7 pt-6 pb-10 max-sm:px-3 max-sm:pt-4 max-sm:pb-10',
                )}
              >
                <main
                  id="main"
                  tabIndex={-1}
                  className={cx(
                    'w-full min-w-0 flex-1 outline-none',
                    fill
                      ? 'flex min-h-0 flex-col'
                      : dockedNav
                        ? width === 'narrow'
                          ? 'max-w-content'
                          : 'max-w-wide'
                        : width === 'narrow'
                          ? 'max-w-content-wide'
                          : 'max-w-landing',
                  )}
                >
                  <Outlet />
                </main>
                {rail ? <RightRail wide={!dockedNav} /> : null}
              </div>
              {!rail && !fill ? (
                <div className="mt-auto max-sm:pb-tabbar">
                  <LandingFooter />
                </div>
              ) : null}
            </div>
          </div>
          <TabBar showPost={!fill} />
        </div>
      )}
    </ClaimProvider>
    </ComposerProvider>
    </AddProductProvider>
    </AuthProvider>
  );
}
