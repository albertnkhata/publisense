import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppShell } from './shell/AppShell';
import { EXPLORE_PAGE, FOCUSED_PAGE, MANAGE_PAGE, MARKETING_PAGE, MESSAGES_PAGE, NO_RAIL_NARROW, SITE_PAGE, STAFF_PAGE } from './shell/layout';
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

// The /teams marketing page and its motion CSS load in their own chunk, so they never weigh on the app bundle.
const TeamsPage = lazy(() => import('./teams/TeamsPage'));

const DevKit = import.meta.env.DEV ? lazy(() => import('./pages/DevKit')) : null;

/**
 * FOUNDATION §9 route table. Real paths; the mockup's #hash routes do not carry over.
 * - Signed-out visitors see a consistent rail-less TopBar frame (with Feed & Categories
 *   links) across every app route — zero layout shift from `/` to boards, posts, or categories.
 * - Signed-in members get the left NavRail on browse routes (/, /feed, /categories,
 *   /c/:category, /search, /b/:board, /h/:hub, /post/:id, /u/:handle), /notifications,
 *   /messages/*, and /admin/*, while Manage, Settings, and 404 keep NavRail drawer-only.
 * - Standalone links (about, terms, privacy, password reset, unsubscribe) use SITE_PAGE.
 * - /teams (marketing landing for product teams) is lazy-loaded and draws its own chrome (MARKETING_PAGE).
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
      { path: 'notifications', handle: NO_RAIL_NARROW, element: <NotificationsPage /> },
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
      {
        path: 'teams',
        handle: MARKETING_PAGE,
        element: (
          <Suspense fallback={<div className="min-h-dvh bg-page" />}>
            <TeamsPage />
          </Suspense>
        ),
      },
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
