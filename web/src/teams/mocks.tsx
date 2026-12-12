import type { ReactNode } from 'react';
import { Icon, StatusPill, TypePill, VerifiedPill, type PostStatus, type PostType } from '../ui';

/*
 * Illustrative product mocks for the /teams page: sample data only, never real
 * boards, numbers or customers. Each is wrapped by its caller in aria-hidden.
 */

function MockFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="tm-mock flex flex-col rounded-lg border border-line bg-card shadow-elevated">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-sm text-ink-muted">
        <span className="size-2 rounded-pill bg-elevated" />
        <span className="size-2 rounded-pill bg-elevated" />
        <span className="size-2 rounded-pill bg-elevated" />
        <span className="ml-2 truncate">{title}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">{children}</div>
    </div>
  );
}

export function ClaimMock() {
  return (
    <MockFrame title="Claim Example app">
      <div className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-subtle text-base font-bold text-ink-secondary">E</span>
        <div className="min-w-0">
          <p className="m-0 font-semibold text-ink">Example app</p>
          <p className="m-0 text-sm text-ink-muted">example.com</p>
        </div>
      </div>
      <div className="flex gap-2 text-sm">
        <span className="rounded-pill border border-line-strong bg-subtle px-3 py-1 font-semibold text-ink">Work email</span>
        <span className="rounded-pill border border-line px-3 py-1 text-ink-muted">DNS record</span>
      </div>
      <div className="flex h-8 items-center rounded-md border border-line-strong px-3 text-base text-ink-secondary">you@example.com</div>
      <div className="flex h-8 items-center justify-center rounded-md bg-brand text-base font-semibold text-on-brand">Send code</div>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
        <VerifiedPill />
        <span className="text-sm text-ink-muted">shown to every visitor</span>
      </div>
    </MockFrame>
  );
}

const TRIAGE: Array<{ votes: number; title: string; type: PostType; status: PostStatus }> = [
  { votes: 248, title: 'Offline mode for the mobile app', type: 'feature', status: 'under_review' },
  { votes: 96, title: 'Crash when uploading large files', type: 'bug', status: 'open' },
  { votes: 61, title: 'Keyboard shortcuts for search', type: 'feature', status: 'planned' },
];

export function TriageMock() {
  return (
    <MockFrame title="Example app · Manage">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-pill bg-brand-soft px-3 py-1 font-semibold text-brand">All</span>
        <span className="rounded-pill border border-line px-3 py-1 text-ink-secondary">Bugs</span>
        <span className="rounded-pill border border-line px-3 py-1 text-ink-secondary">Feature requests</span>
        <span className="ml-auto text-ink-muted">Sorted by votes</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {TRIAGE.map((p) => (
          <li key={p.title} className="flex items-center gap-3 rounded-md border border-line px-3 py-2">
            <span className="flex w-gutter shrink-0 flex-col items-center font-mono text-sm font-semibold text-ink">
              <Icon name="arrow-up" size={12} />
              {p.votes}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-medium text-ink">{p.title}</span>
              <TypePill type={p.type} />
            </span>
            <StatusPill status={p.status} />
          </li>
        ))}
      </ul>
    </MockFrame>
  );
}

export function ShipMock() {
  return (
    <MockFrame title="Example app · Changelog">
      <div className="flex items-center gap-3 rounded-md border border-line p-3">
        <span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">Offline mode for the mobile app</span>
        <StatusPill status="shipped" />
      </div>
      <div className="flex items-center gap-3 rounded-md bg-subtle p-3 text-sm text-ink-secondary">
        <Icon name="bell" size={16} className="text-brand" />
        Every upvoter notified by email and in the app
      </div>
      <div className="mt-1 flex flex-col gap-2 border-l border-line-strong pl-4">
        <p className="m-0 text-xs font-semibold text-ink-muted uppercase">Roadmap and changelog, updated</p>
        <div className="flex items-center gap-2 text-sm text-ink-secondary">
          <span className="text-success">
            <Icon name="check" size={14} />
          </span>
          Offline mode for the mobile app
        </div>
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <Icon name="status-progress" size={14} />
          Keyboard shortcuts for search
        </div>
      </div>
    </MockFrame>
  );
}

export function SoloMock() {
  return (
    <div className="mx-auto flex w-full max-w-list flex-col gap-3 rounded-lg border border-line-strong bg-card p-4 shadow-elevated">
      <div className="mx-auto h-1 w-8 rounded-pill bg-elevated" />
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="grid size-6 place-items-center rounded-sm bg-subtle text-xs text-ink-secondary">E</span>
        Example app
      </div>
      <div className="rounded-md border border-line p-3 text-sm text-ink">Crash when uploading large files</div>
      <div className="flex items-center gap-2 rounded-pill border border-line-strong px-3 py-2 text-sm text-ink-muted">
        Reply as Example app
        <span className="ml-auto grid size-6 place-items-center rounded-pill bg-brand text-on-brand">
          <Icon name="arrow-up" size={12} />
        </span>
      </div>
    </div>
  );
}

const ROADMAP: Array<{ col: string; rows: number }> = [
  { col: 'Planned', rows: 3 },
  { col: 'In progress', rows: 2 },
  { col: 'Shipped', rows: 2 },
];

export function StartupMock() {
  return (
    <div className="grid grid-cols-3 gap-3 rounded-lg border border-line bg-card p-4 shadow-elevated">
      {ROADMAP.map(({ col, rows }) => (
        <div key={col} className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-ink-muted uppercase">{col}</span>
          {Array.from({ length: rows }, (_, i) => (
            <span key={i} className="flex flex-col gap-1 rounded-md border border-line p-2">
              <span className="h-1 w-full rounded-pill bg-elevated" />
              <span className="h-1 w-6 rounded-pill bg-elevated" />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function CompanyMock() {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4 shadow-elevated">
      <div className="flex items-center gap-2 text-base font-semibold text-ink">
        <Icon name="building" size={16} className="text-ink-muted" />
        Example Co
        <span className="ml-auto text-sm font-normal text-ink-muted">company hub</span>
      </div>
      {['Example app', 'Example API', 'Example CLI'].map((name) => (
        <div key={name} className="flex items-center gap-3 rounded-md border border-line px-3 py-2 text-sm">
          <span className="grid size-6 place-items-center rounded-sm bg-subtle text-xs font-bold text-ink-secondary">{name.split(' ')[1]?.[0]}</span>
          <span className="flex-1 text-ink">{name}</span>
          <span className="text-ink-muted">Owner · Admin · Member</span>
        </div>
      ))}
    </div>
  );
}
