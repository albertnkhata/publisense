import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { BoardAvatar, Button, Icon, StatusPill, TeamPill, TypePill, VerifiedBadge, type PostType } from '../ui';

/* ---------------------------------------------------------------------------
 * Shared Surface & Motion Primitives
 * ------------------------------------------------------------------------- */

/**
 * Quiet tonal backdrop plate with subtle pointer-following specular sheen.
 * Writes `--mx` / `--my` directly to the DOM element to avoid React re-renders.
 */
export function TonalPlate({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cx('tp-plate', className)}>
      <div className="tp-plate-inner">{children}</div>
    </div>
  );
}

/**
 * SSR-safe reveal wrapper: always visible during prerender, jsdom, and
 * prefers-reduced-motion; gently reveals below-the-fold sections on scroll.
 */
export function Reveal({ delayMs = 0, className, children }: { delayMs?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'pending' | 'visible'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== 'function') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.98) return;
    setPhase('pending');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPhase('visible');
          io.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 100px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ '--tp-delay': `${delayMs}ms` } as CSSProperties}
      className={cx('tp-reveal', phase === 'pending' && 'tp-reveal-pending', phase === 'visible' && 'tp-reveal-visible', className)}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 1. Hero Board Stage (Triage · Roadmap · Changelog in one calm product window)
 * ------------------------------------------------------------------------- */

type StageView = 'triage' | 'roadmap' | 'changelog';
type StageStatus = 'under_review' | 'planned' | 'in_progress' | 'shipped';
type StageItemId = 'sso' | 'webhook' | 'csv';

interface StageItem {
  id: StageItemId;
  title: string;
  type: PostType;
  votes: number;
  author: string;
  age: string;
  issueKey: string;
  notes: Record<StageStatus, string>;
}

const STAGE_STATUSES: Array<{ value: StageStatus; label: string }> = [
  { value: 'under_review', label: 'Under review' },
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'shipped', label: 'Shipped' },
];

const STAGE_ITEMS: StageItem[] = [
  {
    id: 'sso',
    title: 'SSO via SAML 2.0 and SCIM directory sync',
    type: 'feature',
    votes: 214,
    author: '@sarah_chen',
    age: '2d',
    issueKey: 'VSP-418',
    notes: {
      under_review: 'Reviewing assertion metadata requirements for Okta, Entra ID, and Google Workspace with design partners.',
      planned: 'Scoped for the Q1 security milestone with IdP-initiated SSO and automatic SCIM seat deprovisioning.',
      in_progress: 'Assertion parser and SCIM bearer endpoints are running in staging across four customer sandboxes.',
      shipped: 'Live for all workspaces under Security settings. Every voter has been notified and added to the changelog.',
    },
  },
  {
    id: 'webhook',
    title: 'Webhook retry log truncates payloads over 64 KB',
    type: 'bug',
    votes: 89,
    author: '@marcus_j',
    age: '4d',
    issueKey: 'VSP-429',
    notes: {
      under_review: 'Reproducing the 64 KB truncation boundary in delivery trace logs on large batch webhook events.',
      planned: 'Streaming raw delivery bodies directly from object storage so large payloads render intact.',
      in_progress: 'Patch verified locally and rolling out across regional delivery workers today.',
      shipped: 'Delivery traces now display full payloads up to 2 MB without truncation.',
    },
  },
  {
    id: 'csv',
    title: 'Scheduled CSV exports drop UTC timezone offsets',
    type: 'friction',
    votes: 54,
    author: '@elena_r',
    age: '6d',
    issueKey: 'VSP-403',
    notes: {
      under_review: 'Auditing timestamp formatting across daily and weekly scheduled billing exports.',
      planned: 'Scheduled with our reporting cleanup to emit full RFC 3339 timestamps by default.',
      in_progress: 'Validating backwards compatibility with downstream warehouse importers before rollout.',
      shipped: 'Scheduled exports now include ISO-8601 UTC offsets with an optional workspace timezone setting.',
    },
  },
];

const BASE_CHANGELOG = [
  {
    id: 'cl-audit',
    date: 'Dec 2',
    title: 'Audit log export in JSONL and CSV',
    note: 'Admins can export full security and membership audit histories from Workspace settings.',
    votes: 163,
  },
];

export function HeroBoardStage() {
  const [view, setView] = useState<StageView>('triage');
  const [selectedId, setSelectedId] = useState<StageItemId>('sso');
  const [statuses, setStatuses] = useState<Record<StageItemId, StageStatus>>({
    sso: 'planned',
    webhook: 'in_progress',
    csv: 'under_review',
  });
  const baseId = useId();

  const activeItem = STAGE_ITEMS.find((i) => i.id === selectedId) ?? STAGE_ITEMS[0]!;
  const activeStatus = statuses[activeItem.id];

  const shippedItems = STAGE_ITEMS.filter((item) => statuses[item.id] === 'shipped');
  const roadmapColumns: Array<{ status: Exclude<StageStatus, 'shipped'>; label: string }> = [
    { status: 'under_review', label: 'Under review' },
    { status: 'planned', label: 'Planned' },
    { status: 'in_progress', label: 'In progress' },
  ];

  return (
    <TonalPlate className="tp-stage-plate">
      <div className="tp-window" aria-label="Interactive Publisense board preview">
        {/* Clean Publisense-native header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-page px-5 py-3 max-sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <BoardAvatar name="Vesper" color="var(--tp-swatch-cobalt)" size="sm" decorative />
            <div className="flex min-w-0 items-center gap-1">
              <span className="truncate text-base font-semibold text-ink">Vesper</span>
              <VerifiedBadge size="sm" />
            </div>
            <span className="font-mono text-xs text-ink-muted max-sm:hidden">vesper.dev</span>
          </div>

          <div role="tablist" aria-label="Board preview views" className="flex items-center gap-1 rounded-md border border-line bg-subtle p-1">
            {(
              [
                { id: 'triage', label: 'Triage' },
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'changelog', label: 'Changelog' },
              ] as const
            ).map((tab) => {
              const selected = view === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${baseId}-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  onClick={() => setView(tab.id)}
                  className={cx(
                    'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-medium transition-colors duration-120',
                    selected ? 'bg-card font-semibold text-ink' : 'bg-transparent text-ink-secondary hover:text-ink',
                  )}
                >
                  {tab.label}
                  {tab.id === 'changelog' ? (
                    <span className="ml-1 font-mono text-xs text-ink-muted tabular-nums">{BASE_CHANGELOG.length + shippedItems.length}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active View Panel */}
        <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${view}`} className="tp-panel-enter" key={view}>
          {view === 'triage' ? (
            <div className="tp-hero-grid divide-x divide-line max-md:divide-x-0 max-md:divide-y">
              {/* Ranked Triage List */}
              <div className="flex flex-col divide-y divide-line">
                {STAGE_ITEMS.map((item) => {
                  const isSelected = item.id === activeItem.id;
                  const status = statuses[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(item.id)}
                      className={cx(
                        'flex w-full cursor-pointer items-center gap-4 border-0 px-5 py-4 text-left transition-colors duration-120 max-sm:gap-3 max-sm:px-4',
                        isSelected ? 'bg-subtle' : 'bg-card hover:bg-subtle/60',
                      )}
                    >
                      <span className="flex w-9 shrink-0 flex-col items-center rounded-sm border border-line bg-page py-1 font-mono text-sm font-semibold text-ink tabular-nums">
                        {item.votes}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-base font-semibold text-ink">{item.title}</span>
                        <span className="flex flex-wrap items-center gap-2">
                          <TypePill type={item.type} />
                          <span className="text-xs text-ink-muted">
                            {item.author} · {item.age}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0">
                        <StatusPill status={status} />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Official Response & Status Control */}
              <div className="flex flex-col justify-between gap-5 bg-page p-5 max-sm:p-4">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted">Status</span>
                    <span className="font-mono text-xs text-ink-muted">{activeItem.issueKey}</span>
                  </div>

                  <div role="group" aria-label="Change request status" className="grid grid-cols-2 gap-2">
                    {STAGE_STATUSES.map((s) => {
                      const active = activeStatus === s.value;
                      return (
                        <button
                          key={s.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStatuses((prev) => ({ ...prev, [activeItem.id]: s.value }))}
                          className={cx(
                            'flex h-7 cursor-pointer items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors duration-120',
                            active
                              ? s.value === 'shipped'
                                ? 'tp-chip-success font-semibold'
                                : 'tp-chip-brand font-semibold'
                              : 'border-line bg-card text-ink-secondary hover:border-line-strong hover:text-ink',
                          )}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-md border border-line bg-subtle p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <BoardAvatar name="Vesper" color="var(--tp-swatch-cobalt)" size="xs" decorative />
                      <span className="text-sm font-semibold text-ink">Vesper</span>
                      <VerifiedBadge size="sm" />
                      <TeamPill />
                    </div>
                    <p className="m-0 text-sm text-ink-secondary">{activeItem.notes[activeStatus]}</p>
                  </div>
                </div>

                <div aria-live="polite" className="flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
                  <span className="flex items-center gap-2 truncate">
                    <span className={activeStatus === 'shipped' ? 'text-success' : 'text-brand'}>
                      <Icon name="check-circle" size={14} />
                    </span>
                    <span className="truncate">
                      {activeStatus === 'shipped'
                        ? `${activeItem.votes} voters notified · Added to Changelog`
                        : `${activeItem.votes} followers subscribed to updates`}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          ) : view === 'roadmap' ? (
            <div className="grid grid-cols-3 divide-x divide-line bg-page max-md:grid-cols-1 max-md:divide-x-0 max-md:divide-y">
              {roadmapColumns.map((col) => {
                const items = STAGE_ITEMS.filter((i) => statuses[i.id] === col.status);
                return (
                  <div key={col.status} className="flex flex-col gap-3 p-5 max-sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={col.status} />
                      <span className="font-mono text-xs text-ink-muted tabular-nums">{items.length}</span>
                    </div>
                    {items.length === 0 ? (
                      <p className="m-0 py-4 text-xs text-ink-muted">Nothing in {col.label.toLowerCase()} right now.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {items.map((item) => (
                          <div key={item.id} className="rounded-md border border-line bg-card p-3">
                            <div className="text-sm font-semibold text-ink">{item.title}</div>
                            <div className="mt-2 flex items-center justify-between text-xs text-ink-muted">
                              <TypePill type={item.type} />
                              <span className="font-mono tabular-nums">{item.votes}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-line bg-page">
              {shippedItems.map((item) => (
                <div key={item.id} className="flex flex-wrap items-start gap-4 px-5 py-4 max-sm:px-4">
                  <span className="w-date shrink-0 font-mono text-xs text-ink-muted">Just now</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-ink">{item.title}</span>
                      <StatusPill status="shipped" />
                    </div>
                    <p className="mt-1 mb-0 text-sm text-ink-secondary">{item.notes.shipped}</p>
                  </div>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">{item.votes} votes</span>
                </div>
              ))}
              {BASE_CHANGELOG.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-start gap-4 px-5 py-4 max-sm:px-4">
                  <span className="w-date shrink-0 font-mono text-xs text-ink-muted">{entry.date}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-ink">{entry.title}</span>
                      <StatusPill status="shipped" />
                    </div>
                    <p className="mt-1 mb-0 text-sm text-ink-secondary">{entry.note}</p>
                  </div>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">{entry.votes} votes</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </TonalPlate>
  );
}

/* ---------------------------------------------------------------------------
 * 2. Ownership Plate (Work Email Code / DNS TXT Proof)
 * ------------------------------------------------------------------------- */

export function OwnershipPlate() {
  const [method, setMethod] = useState<'email' | 'dns'>('email');
  const [dnsVerified, setDnsVerified] = useState(false);
  const baseId = useId();
  const verified = method === 'email' ? true : dnsVerified;

  return (
    <TonalPlate>
      <div className="tp-window">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-page px-4 py-3">
          <div role="tablist" aria-label="Domain verification method" className="flex gap-1 rounded-md border border-line bg-subtle p-1">
            <button
              id={`${baseId}-tab-email`}
              type="button"
              role="tab"
              aria-selected={method === 'email'}
              aria-controls={`${baseId}-panel`}
              onClick={() => setMethod('email')}
              className={cx(
                'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-medium transition-colors duration-120',
                method === 'email' ? 'bg-card font-semibold text-ink' : 'bg-transparent text-ink-secondary hover:text-ink',
              )}
            >
              Work email
            </button>
            <button
              id={`${baseId}-tab-dns`}
              type="button"
              role="tab"
              aria-selected={method === 'dns'}
              aria-controls={`${baseId}-panel`}
              onClick={() => setMethod('dns')}
              className={cx(
                'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-medium transition-colors duration-120',
                method === 'dns' ? 'bg-card font-semibold text-ink' : 'bg-transparent text-ink-secondary hover:text-ink',
              )}
            >
              DNS TXT
            </button>
          </div>
          <span className="font-mono text-xs text-ink-muted">vesper.dev</span>
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={method === 'email' ? `${baseId}-tab-email` : `${baseId}-tab-dns`}
          className="tp-panel-enter flex flex-col gap-4 p-5 max-sm:p-4"
          key={method}
        >
          {method === 'email' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-medium text-ink">maya@vesper.dev</span>
                <span className="tp-chip-success inline-flex items-center gap-1 rounded-pill border px-2 py-0 text-xs font-semibold">
                  <Icon name="check" size={12} strokeWidth={2.2} />
                  Verified
                </span>
              </div>
              <div className="flex items-center gap-1" aria-label="Verification code 482915">
                {['4', '8', '2', '9', '1', '5'].map((digit, i) => (
                  <span
                    key={i}
                    className="grid size-8 place-items-center rounded-sm border border-line-strong bg-subtle font-mono text-sm font-semibold text-ink max-sm:size-7"
                  >
                    {digit}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-2 rounded-md border border-line bg-subtle p-3 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Host</span>
                  <span className="truncate text-ink">_publisense.vesper.dev</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Type</span>
                  <span className="text-ink">TXT</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Value</span>
                  <span className="truncate text-ink-secondary">publisense-verify=8f3a9c41e2</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">Shared email hosts excluded</span>
                {dnsVerified ? (
                  <span className="tp-chip-success inline-flex items-center gap-1 rounded-pill border px-2 py-1 text-xs font-semibold">
                    <Icon name="check" size={12} strokeWidth={2.2} />
                    Verified
                  </span>
                ) : (
                  <Button size="sm" onClick={() => setDnsVerified(true)}>
                    Verify record
                  </Button>
                )}
              </div>
            </>
          )}

          {/* Live board identity strip */}
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex min-w-0 items-center gap-2">
              <BoardAvatar name="Vesper" color="var(--tp-swatch-cobalt)" size="xs" decorative />
              <span className="truncate text-sm font-semibold text-ink">Vesper</span>
              {verified ? <VerifiedBadge size="sm" /> : null}
            </div>
            {verified ? <TeamPill /> : <span className="text-xs text-ink-muted">Unclaimed</span>}
          </div>
        </div>
      </div>
    </TonalPlate>
  );
}

/* ---------------------------------------------------------------------------
 * 3. Triage & Merge Plate (Fold duplicates + 10-minute undo + ship alert)
 * ------------------------------------------------------------------------- */

export function TriagePlate() {
  const [merged, setMerged] = useState(false);
  const [shipped, setShipped] = useState(false);

  const voteTotal = merged ? 180 : 142;

  return (
    <TonalPlate>
      <div className="tp-window">
        {/* Canonical Thread */}
        <div className="flex items-center justify-between gap-3 border-b border-line p-5 max-sm:items-start max-sm:p-4">
          <div className="flex min-w-0 items-center gap-3 max-sm:items-start">
            <span
              aria-label="Canonical vote count"
              className={cx(
                'grid h-8 min-w-9 shrink-0 place-items-center rounded-sm border px-2 font-mono text-sm font-semibold tabular-nums transition-colors duration-180',
                merged ? 'tp-chip-success' : 'border-line bg-subtle text-ink',
              )}
            >
              {voteTotal}
            </span>
            <div className="min-w-0">
              <div className="text-base font-semibold text-ink">SSO via SAML 2.0 and SCIM sync</div>
              <div className="text-xs text-ink-muted">
                {merged ? 'Consolidated votes and followers' : 'Canonical thread · @sarah_chen'}
              </div>
            </div>
          </div>
          <span className="shrink-0">
            <StatusPill status={shipped ? 'shipped' : 'planned'} />
          </span>
        </div>

        {/* Duplicate Thread / Undo State */}
        <div className="border-b border-line bg-page p-5 max-sm:p-4">
          {merged ? (
            <div className="tp-panel-enter flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-subtle px-4 py-3">
              <div className="flex min-w-0 items-center gap-2 text-sm text-ink">
                <span className="text-success">
                  <Icon name="check-circle" size={16} />
                </span>
                <span>Merged +38 votes · Undo available for 10m</span>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setMerged(false)}>
                Undo
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-line-strong bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 rounded-sm border border-line bg-subtle px-2 py-1 font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                  +38
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">Add Okta enterprise SAML login</div>
                  <div className="text-xs text-ink-muted">Duplicate thread</div>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setMerged(true)}>
                Merge
              </Button>
            </div>
          )}
        </div>

        {/* Ship Transition Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 max-sm:px-4">
          <span className="text-xs text-ink-secondary" aria-live="polite">
            {shipped ? `${voteTotal} voters notified · Published to Changelog` : `${voteTotal} voters notified automatically on ship`}
          </span>
          <button
            type="button"
            aria-pressed={shipped}
            onClick={() => setShipped((s) => !s)}
            className={cx(
              'cursor-pointer rounded-md border px-3 py-1 text-xs font-semibold transition-colors duration-120',
              shipped ? 'tp-chip-success' : 'border-line-strong bg-card text-ink hover:bg-subtle',
            )}
          >
            {shipped ? 'Shipped ✓' : 'Mark shipped'}
          </button>
        </div>
      </div>
    </TonalPlate>
  );
}

/* ---------------------------------------------------------------------------
 * 4. Unified Stack & Company Hub Showcase (Two hairline-divided panels)
 * ------------------------------------------------------------------------- */

type StackTab = 'issues' | 'webhooks' | 'badge';

const HUB_BOARDS = [
  { id: 'editor', name: 'Vesper Editor', color: 'var(--tp-swatch-cobalt)', posts: 84, note: 'Command palette & multi-cursor' },
  { id: 'cli', name: 'Vesper CLI', color: 'var(--tp-swatch-slate)', posts: 47, note: 'JSON output mode for CI pipelines' },
  { id: 'cloud', name: 'Vesper Cloud', color: 'var(--tp-swatch-emerald)', posts: 116, note: 'SAML 2.0 SSO & regional residency' },
] as const;

export function StackAndHubShowcase() {
  const [stackTab, setStackTab] = useState<StackTab>('issues');
  const [copied, setCopied] = useState(false);
  const [selectedBoard, setSelectedBoard] = useState<(typeof HUB_BOARDS)[number]['id']>('cloud');
  const baseId = useId();

  const activeBoard = HUB_BOARDS.find((b) => b.id === selectedBoard) ?? HUB_BOARDS[2];
  const badgeSnippet = '[![Feedback on Publisense](https://publisense.app/badge/vesper.svg)](https://publisense.app/b/vesper)';

  const copyBadge = () => {
    setCopied(true);
    void navigator.clipboard?.writeText(badgeSnippet).catch(() => {});
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="tp-stack-frame">
      {/* Left Cell: Engineering Stack & Badge */}
      <div className="tp-stack-cell flex flex-col justify-between gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-md font-semibold text-ink">Issue trackers, webhooks &amp; badges</h3>
            <div role="tablist" aria-label="Stack integration preview" className="flex gap-1 rounded-md border border-line bg-card p-1">
              {(
                [
                  { id: 'issues', label: 'Linear & GitHub' },
                  { id: 'webhooks', label: 'Slack' },
                  { id: 'badge', label: 'Badge' },
                ] as const
              ).map((t) => {
                const selected = stackTab === t.id;
                return (
                  <button
                    key={t.id}
                    id={`${baseId}-tab-${t.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    onClick={() => setStackTab(t.id)}
                    className={cx(
                      'cursor-pointer rounded-sm border-0 px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-120',
                      selected ? 'bg-subtle font-semibold text-ink' : 'bg-transparent text-ink-muted hover:text-ink',
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="m-0 text-sm text-ink-secondary">
            Export pre-filled issues in one click, sync completed work back over webhooks, or embed live open counts in your docs.
          </p>
        </div>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${stackTab}`}
          className="tp-window tp-panel-enter flex flex-col gap-3 p-4"
          key={stackTab}
        >
          {stackTab === 'issues' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-semibold text-ink">VSP-418 · vesper/cloud PR 842</span>
                <StatusPill status="shipped" />
              </div>
              <div className="rounded-sm border border-line bg-subtle p-3 font-mono text-xs text-ink-secondary">
                <div>## [Feature request] SSO via SAML 2.0</div>
                <div className="mt-1 text-ink-muted">Inbound webhook: Done → Shipped</div>
              </div>
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>POST /api/webhook</span>
                <span className="font-mono text-success">200 OK</span>
              </div>
            </>
          ) : stackTab === 'webhooks' ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-ink">#product-signals</span>
                <span className="text-ink-muted">Slack · Discord · JSON</span>
              </div>
              <div className="rounded-sm border border-line bg-subtle p-3">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-ink">Webhook retry log truncates payloads</span>
                  <span className="shrink-0 font-mono text-xs whitespace-nowrap text-brand tabular-nums">89 votes</span>
                </div>
                <p className="mt-1 mb-0 text-xs text-ink-secondary">
                  Vesper moved status to In progress · Reply by @maya
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <svg viewBox="0 0 132 20" width="132" height="20" role="img" aria-label="feedback: 142 open" className="tp-badge-svg">
                  <rect width="62" height="20" className="tp-badge-label-bg" />
                  <rect x="62" width="70" height="20" className="tp-badge-brand-bg" />
                  <text x="31" y="14" textAnchor="middle" className="tp-badge-text">
                    feedback
                  </text>
                  <text x="97" y="14" textAnchor="middle" className="tp-badge-text">
                    142 open
                  </text>
                </svg>
                <Button size="sm" variant="secondary" onClick={copyBadge}>
                  {copied ? 'Copied' : 'Copy Markdown'}
                </Button>
              </div>
              <div className="scrollbar-none overflow-x-auto rounded-sm border border-line bg-subtle px-3 py-2 font-mono text-xs whitespace-nowrap text-ink-secondary">
                <code>{badgeSnippet}</code>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right Cell: Company Hubs */}
      <div className="tp-stack-cell flex flex-col justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-md font-semibold text-ink">Company Hubs for multi-product suites</h3>
          <p className="m-0 text-sm text-ink-secondary">
            Verify once across your domains and manage every board from one Owner, Admin, and Member roster.
          </p>
        </div>

        <div className="tp-window flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-subtle px-3 py-2">
            <div className="flex items-center gap-2">
              <Icon name="building" size={15} />
              <span className="text-sm font-semibold text-ink">Vesper Inc.</span>
              <VerifiedBadge size="sm" />
            </div>
            <span className="font-mono text-xs text-ink-muted">vesper.dev · vespercloud.io</span>
          </div>

          <div className="hidden px-8 sm:block" aria-hidden="true">
            <svg viewBox="0 0 320 22" width="100%" height="22" preserveAspectRatio="none">
              <path d="M160,0 V11 H54 V22" className="tp-beam-track" />
              <path d="M160,0 V22" className="tp-beam-track" />
              <path d="M160,0 V11 H266 V22" className="tp-beam-track" />
              <path
                d={selectedBoard === 'editor' ? 'M160,0 V11 H54 V22' : selectedBoard === 'cli' ? 'M160,0 V22' : 'M160,0 V11 H266 V22'}
                className="tp-beam-flow"
              />
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1">
            {HUB_BOARDS.map((b) => {
              const active = b.id === selectedBoard;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedBoard(b.id)}
                  className={cx(
                    'flex cursor-pointer items-center gap-2 rounded-md border p-2 text-left transition-colors duration-120',
                    active ? 'tp-chip-brand' : 'border-line bg-card hover:border-line-strong',
                  )}
                >
                  <BoardAvatar name={b.name} color={b.color} size="xs" decorative />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink">{b.name}</div>
                    <div className="font-mono text-xs text-ink-muted tabular-nums">{b.posts}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
            <span className="truncate text-ink-secondary">
              <strong className="font-semibold text-ink">{activeBoard.name}:</strong> {activeBoard.note}
            </span>
            <span className="font-mono text-ink-muted">Owner · Admin · Member</span>
          </div>
        </div>
      </div>
    </div>
  );
}
