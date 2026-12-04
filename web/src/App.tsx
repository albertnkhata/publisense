import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppShell } from './shell/AppShell';
import { EXPLORE_PAGE, FOCUSED_PAGE, MANAGE_PAGE, MESSAGES_PAGE, SITE_PAGE, STAFF_PAGE } from './shell/layout';
import { NotFound } from './pages/NotFound';
import { RouteError } from './pages/RouteError';
import {
  AboutPage,
  AdminDisputesPage,
  AdminOverviewPage,
  AdminProductsPage,
  AdminCompaniesPage,
  AdminReportsPage,
  AdminTeamPage,
  AuthResetPage,
  BoardManagePage,
  BoardPage,
  CategoriesPage,
  CategoryPage,
  ConversationPage,
  FeedPage,
  HomePage,
  HubManagePage,
  HubPage,
  MessagesPage,
  NewConversationPage,
  NoConversationPage,
  NotificationsPage,
  PostPage,
  PrivacyPage,
  SearchPage,
  SettingsPage,
  TermsPage,
  UnsubscribePage,
  UserPage,
} from './pages/routes';

const DevKit = import.meta.env.DEV ? lazy(() => import('./pages/DevKit')) : null;

/**
 * FOUNDATION §9 route table. Real paths; the mockup's #hash routes do not carry over.
 * - Public & user routes share a TopBar-first AppShell (no left NavRail) with mobile TabBar:
 *   - Browse routes (/feed, /search, /b/:board, /h/:hub, /post/:id, /u/:handle) include RightRail.
 *   - Wide discovery (/, /categories, /c/:category) and Manage drop RightRail for a wide column.
 *   - Focused/utility routes (Notifications, Settings, 404) use a narrow centered column; Messages uses fill.
 * - Staff `/admin/*` opts into the left NavRail (`STAFF_PAGE`) for AdminSections.
 * - Standalone links (about, terms, privacy, password reset, unsubscribe) use SITE_PAGE.
 */
export const routes = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, handle: EXPLORE_PAGE, element: <HomePage /> },
      { path: 'feed', element: <FeedPage /> },
      { path: 'categories', handle: EXPLORE_PAGE, element: <CategoriesPage /> },
      { path: 'c/:category', handle: EXPLORE_PAGE, element: <CategoryPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'b/:board', element: <BoardPage /> },
      { path: 'b/:board/manage', handle: MANAGE_PAGE, element: <BoardManagePage /> },
      { path: 'h/:hub', element: <HubPage /> },
      { path: 'h/:hub/manage', handle: MANAGE_PAGE, element: <HubManagePage /> },
      { path: 'post/:id', element: <PostPage /> },
      { path: 'u/:handle', element: <UserPage /> },
      { path: 'notifications', handle: FOCUSED_PAGE, element: <NotificationsPage /> },
      {
        path: 'messages',
        handle: MESSAGES_PAGE,
        element: <MessagesPage />,
        children: [
          { index: true, element: <NoConversationPage /> },
          { path: 'to/:handle', element: <NewConversationPage /> },
          { path: ':id', element: <ConversationPage /> },
        ],
      },
      { path: 'settings', handle: FOCUSED_PAGE, element: <SettingsPage /> },
      { path: 'about', handle: SITE_PAGE, element: <AboutPage /> },
      { path: 'privacy', handle: SITE_PAGE, element: <PrivacyPage /> },
      { path: 'terms', handle: SITE_PAGE, element: <TermsPage /> },
      { path: 'auth/reset', handle: SITE_PAGE, element: <AuthResetPage /> },
      { path: 'unsubscribe', handle: SITE_PAGE, element: <UnsubscribePage /> },
      // Staff Command Centre: NavRail (with AdminSections), no right rail, wide content column.
      {
        path: 'admin',
        handle: STAFF_PAGE,
        children: [
          { index: true, element: <AdminOverviewPage /> },
          { path: 'products', element: <AdminProductsPage /> },
          { path: 'companies', element: <AdminCompaniesPage /> },
          { path: 'reports', element: <AdminReportsPage /> },
          { path: 'disputes', element: <AdminDisputesPage /> },
          { path: 'team', element: <AdminTeamPage /> },
        ],
      },
      { path: '*', handle: FOCUSED_PAGE, element: <NotFound /> },
    ],
  },
  ...(DevKit
    ? [
        {
          path: '/dev/kit',
          errorElement: <RouteError />,
          element: (
            <Suspense fallback={null}>
              <DevKit />
            </Suspense>
          ),
        },
      ]
    : []),
];

let browserRouter: ReturnType<typeof createBrowserRouter> | null = null;

export function App() {
  browserRouter ??= createBrowserRouter(routes);
  return <RouterProvider router={browserRouter} />;
}
