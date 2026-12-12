import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../App';
import { Providers } from '../Providers';
import { shellLayoutFor } from '../shell/layout';
import { statusAt, votesAt } from '../teams/HeroDemo';

function renderTeams() {
  const router = createMemoryRouter(routes, { initialEntries: ['/teams'] });
  return render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
}

describe('/teams marketing page', () => {
  it('lazy-loads into its own chrome with the hero headline', async () => {
    renderTeams();
    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Your users are already talking. Answer them in public.');
    // Its own nav, not the app TopBar.
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeTruthy();
    expect(screen.queryByRole('complementary', { name: 'Sidebar' })).toBeNull();
  });

  it('links "Find your product" to search and shows undecided copy as placeholders', async () => {
    renderTeams();
    await screen.findByRole('heading', { level: 1 });
    for (const link of screen.getAllByRole('link', { name: 'Find your product' })) {
      expect(link.getAttribute('href')).toBe('/search');
    }
    expect(screen.getAllByRole('button', { name: /Claim your board/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('note').length).toBeGreaterThanOrEqual(6);
  });

  it('switches size tabs with the keyboard and opens FAQ answers', async () => {
    renderTeams();
    await screen.findByRole('heading', { level: 1 });
    const tablist = screen.getByRole('tablist', { name: 'Team size' });
    const [first, second] = within(tablist).getAllByRole('tab');
    expect(first?.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(second?.getAttribute('aria-selected')).toBe('true');

    const q = screen.getByRole('button', { name: 'Do we have to install anything?' });
    expect(q.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(q);
    expect(q.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/no SDK and no widget/)).toBeTruthy();
  });

  it('uses the bare shell chrome', () => {
    expect(shellLayoutFor([{ chrome: 'bare' }])).toEqual({ nav: false, rail: false, width: 'wide', chrome: 'bare', fill: false });
  });

  it('hero timeline steps through statuses and ticks votes 231 → 248', () => {
    expect(statusAt(0)).toBe('under_review');
    expect(statusAt(2400)).toBe('planned');
    expect(statusAt(3600)).toBe('in_progress');
    expect(statusAt(5200)).toBe('shipped');
    expect(votesAt(0)).toBe(231);
    expect(votesAt(4400)).toBeGreaterThan(231);
    expect(votesAt(4400)).toBeLessThan(248);
    expect(votesAt(5200)).toBe(248);
  });
});
