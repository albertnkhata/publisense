import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { ClaimProvider } from '../claim/ClaimDialog';
import { TeamsPage } from '../pages/TeamsPage';
import { renderWith } from './renderApp';

function renderTeams() {
  return renderWith(
    <ClaimProvider>
      <TeamsPage />
    </ClaimProvider>,
    { path: '/teams', viewer: null },
  );
}

describe('TeamsPage marketing landing page', () => {
  it('renders a single H1, full document title, and opens Claim your product dialog from primary CTA', async () => {
    renderTeams();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe('Listen in public.Ship what matters.');
    expect(document.title).toBe('Publisense for Teams · Listen in public. Ship what matters.');
    expect(screen.getByRole('link', { name: 'Browse boards' }).getAttribute('href')).toBe('/');

    fireEvent.click(screen.getAllByRole('button', { name: 'Claim your product' })[0]!);
    expect(await screen.findByRole('dialog', { name: 'Claim your product' })).toBeTruthy();
  });

  it('switches status and syncs live across Triage, Roadmap, and Changelog views in HeroBoardStage', () => {
    renderTeams();

    const statusGroup = screen.getByRole('group', { name: 'Change request status' });
    fireEvent.click(within(statusGroup).getByRole('button', { name: 'Shipped' }));
    expect(screen.getByText('214 voters notified · Added to Changelog')).toBeTruthy();

    const viewTabs = screen.getByRole('tablist', { name: 'Board preview views' });
    fireEvent.click(within(viewTabs).getByRole('tab', { name: /Changelog/ }));
    expect(screen.getByText('Just now')).toBeTruthy();
    expect(screen.getByText('Audit log export in JSONL and CSV')).toBeTruthy();

    fireEvent.click(within(viewTabs).getByRole('tab', { name: 'Roadmap' }));
    expect(screen.getByText('Nothing in planned right now.')).toBeTruthy();
  });

  it('toggles Work email and DNS TXT verification in OwnershipPlate', () => {
    renderTeams();

    const methodTabs = screen.getByRole('tablist', { name: 'Domain verification method' });
    fireEvent.click(within(methodTabs).getByRole('tab', { name: 'DNS TXT' }));
    expect(screen.getByText('_publisense.vesper.dev')).toBeTruthy();
    expect(screen.getByText('Unclaimed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Verify record' }));
    expect(screen.getByText('Verified')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Verify record' })).toBeNull();
  });

  it('merges duplicates (142 -> 180), restores via Undo, and marks shipped in TriagePlate', () => {
    renderTeams();

    const votes = screen.getByLabelText('Canonical vote count');
    expect(votes.textContent).toBe('142');
    fireEvent.click(screen.getByRole('button', { name: 'Merge' }));
    expect(votes.textContent).toBe('180');
    expect(screen.getByText('Merged +38 votes · Undo available for 10m')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Mark shipped' }));
    expect(screen.getByText('180 voters notified · Published to Changelog')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(votes.textContent).toBe('142');
  });

  it('switches stack integration tabs, copies badge snippet, and selects Company Hub boards', () => {
    renderTeams();

    const stackTabs = screen.getByRole('tablist', { name: 'Stack integration preview' });
    fireEvent.click(within(stackTabs).getByRole('tab', { name: 'Slack' }));
    expect(screen.getByText('#product-signals')).toBeTruthy();

    fireEvent.click(within(stackTabs).getByRole('tab', { name: 'Badge' }));
    expect(screen.getByRole('img', { name: 'feedback: 142 open' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy Markdown' }));
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Vesper CLI/ }));
    expect(screen.getByText(/JSON output mode for CI pipelines/)).toBeTruthy();
  });
});
