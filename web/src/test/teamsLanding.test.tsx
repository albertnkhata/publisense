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
  it('renders a single H1, key assurances, and opens Claim your product dialog from primary CTA', async () => {
    renderTeams();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe('Turn public feedback into shipped momentum.');
    expect(document.title).toBe('Publisense for Teams · Turn public feedback into shipped work');
    expect(screen.getByText('Domain-verified teams')).toBeTruthy();
    expect(screen.getByText('Linear, GitHub & Slack sync')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Browse live boards' })[0]?.getAttribute('href')).toBe('/');

    fireEvent.click(screen.getAllByRole('button', { name: 'Claim your product' })[0]!);
    expect(await screen.findByRole('dialog', { name: 'Claim your product' })).toBeTruthy();
  });

  it('updates downstream sync and post selection in the interactive HeroWorkbenchStage', () => {
    renderTeams();

    expect(screen.getByText('12 shipped')).toBeTruthy();
    const statusGroup = screen.getByRole('group', { name: 'Try changing status' });
    fireEvent.click(within(statusGroup).getByRole('button', { name: 'Shipped' }));
    expect(screen.getByText('13 shipped')).toBeTruthy();
    expect(screen.getByText('214 voters emailed & alerted')).toBeTruthy();
    expect(screen.getByText('ACME-418 · Done')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Webhook retry log truncates payloads/ }));
    expect(screen.getByText('ACME-429')).toBeTruthy();
    expect(screen.getByText('89 voters notified: In progress')).toBeTruthy();
  });

  it('toggles work email and DNS TXT verification in DomainVerifyArtifact', () => {
    renderTeams();

    const tablist = screen.getByRole('tablist', { name: 'Domain verification method' });
    fireEvent.click(within(tablist).getByRole('tab', { name: 'DNS TXT record' }));
    expect(screen.getByText('_publisense.acme.dev')).toBeTruthy();
    expect(screen.getByText('publisense-verify=8f3a9c41e2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Verify DNS record' }));
    expect(screen.getByRole('button', { name: 'DNS record verified' })).toBeTruthy();
  });

  it('merges duplicates (142 -> 180) and restores via Undo in MergeArtifact', () => {
    renderTeams();

    const voteBadge = screen.getByLabelText('Primary post vote count');
    expect(voteBadge.textContent).toBe('142');
    expect(screen.getByText('Add Okta / enterprise SAML login')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Merge duplicates' }));
    expect(voteBadge.textContent).toBe('180');
    expect(screen.getByText('Merged +38 votes & followers')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(voteBadge.textContent).toBe('142');
    expect(screen.getByText('Add Okta / enterprise SAML login')).toBeTruthy();
  });

  it('switches engineering integration tabs and copies the SVG badge snippet', () => {
    renderTeams();

    const tabs = screen.getByRole('tablist', { name: 'Engineering integration showcase' });
    fireEvent.click(within(tabs).getByRole('tab', { name: 'GitHub' }));
    expect(screen.getByText('acme/cloud · PR 842')).toBeTruthy();

    fireEvent.click(within(tabs).getByRole('tab', { name: 'Slack & Discord' }));
    expect(screen.getByText('#product-signals')).toBeTruthy();

    fireEvent.click(within(tabs).getByRole('tab', { name: 'SVG Badge' }));
    expect(screen.getByRole('img', { name: 'feedback: 142 open' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy snippet' }));
    expect(screen.getByRole('button', { name: 'Copied snippet' })).toBeTruthy();
  });

  it('updates CompanyHubArtifact focus and LifecycleExplorer stages', () => {
    renderTeams();

    fireEvent.click(screen.getByRole('button', { name: /Acme CLI/ }));
    expect(screen.getByText(/Non-interactive JSON output flag/)).toBeTruthy();

    const lifecycle = screen.getByRole('tablist', { name: 'Feedback status lifecycle' });
    fireEvent.click(within(lifecycle).getByRole('tab', { name: /Planned/ }));
    expect(screen.getByText(/Automatically appears on your public Roadmap tab/)).toBeTruthy();
    fireEvent.click(within(lifecycle).getByRole('tab', { name: /Open/ }));
    expect(screen.getByText(/Lands at the top of your Triage inbox/)).toBeTruthy();
  });

  it('expands and collapses FAQ accordion items with accessible attributes', () => {
    renderTeams();

    const secondBtn = screen.getByRole('button', { name: 'What happens if users already posted feedback before we claimed?' });
    expect(secondBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(secondBtn);
    expect(secondBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/Every existing post, vote, and comment stays intact/)).toBeTruthy();

    fireEvent.click(secondBtn);
    expect(secondBtn.getAttribute('aria-expanded')).toBe('false');
  });
});
