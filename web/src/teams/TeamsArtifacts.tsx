import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { BrandSymbol } from '../shell/BrandMark';
import { BoardAvatar, Button, Icon, StatusPill, TeamPill, TypePill, VerifiedBadge, type PostStatus, type PostType } from '../ui';

/* ---------------------------------------------------------------------------
 * Shared Interactive Primitives (SpotlightCard & SSR-safe Scroll Reveal)
 * ------------------------------------------------------------------------- */

/**
 * Architectural surface card with subtle pointer-tracking radial sheen.
 * Updates `--mx` / `--my` directly on the DOM node to avoid React re-renders.
 */
export function SpotlightCard({
  as: Tag = 'div',
  className,
  children,
}: {
  as?: 'div' | 'article' | 'section';
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <Tag ref={ref} onPointerMove={onPointerMove} className={cx('tm-spotlight', className)}>
      <div className="tm-spotlight-inner">{children}</div>
    </Tag>
  );
}

/**
 * SSR-safe reveal wrapper: always visible during prerender, jsdom tests, and
 * reduced-motion; only staggers below-the-fold sections in live browsers.
 */
export function Reveal({
  delayMs = 0,
  className,
  children,
}: {
  delayMs?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'idle' | 'pending' | 'visible'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver !== 'function') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94) return;
    setPhase('pending');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPhase('visible');
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ '--tm-delay': `${delayMs}ms` } as CSSProperties}
      className={cx(
        'tm-reveal',
        phase === 'pending' && 'tm-reveal-pending',
        phase === 'visible' && 'tm-reveal-visible',
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 1. Hero Workbench Stage (Interactive Live Board & Triage Showcase)
 * ------------------------------------------------------------------------- */

type DemoStageStatus = 'under_review' | 'planned' | 'in_progress' | 'shipped';
type DemoPostId = 'sso' | 'webhook' | 'csv';

interface DemoPost {
  id: DemoPostId;
  title: string;
  type: PostType;
  votes: number;
  author: string;
  age: string;
  linearKey: string;
  replies: Record<DemoStageStatus, { note: string; notify: string; linearState: string; webhookState: string }>;
}

const DEMO_STATUSES: Array<{ value: DemoStageStatus; label: string }> = [
  { value: 'under_review', label: 'Under review' },
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'shipped', label: 'Shipped' },
];

const DEMO_POSTS: DemoPost[] = [
  {
    id: 'sso',
    title: 'SSO via SAML 2.0 & SCIM directory sync',
    type: 'feature',
    votes: 214,
    author: '@sarah_chen',
    age: '2d',
    linearKey: 'ACME-418',
    replies: {
      under_review: {
        note: 'Validating Okta, Entra ID, and Google Workspace assertion metadata requirements with enterprise pilots.',
        notify: '214 followers notified: Under review',
        linearState: 'ACME-418 · Triage',
        webhookState: 'Slack #product-signals queued',
      },
      planned: {
        note: 'Scoped for the Q1 security milestone with IdP-initiated SSO and automatic SCIM seat deprovisioning.',
        notify: '214 voters notified: Added to Roadmap',
        linearState: 'ACME-418 · Scheduled',
        webhookState: 'Slack #product-signals delivered',
      },
      in_progress: {
        note: 'Core SAML assertion parser and SCIM bearer endpoints are running in staging across four customer sandboxes.',
        notify: '214 voters notified: In progress',
        linearState: 'ACME-418 · In Progress',
        webhookState: 'GitHub PR 842 linked',
      },
      shipped: {
        note: 'Now live for every workspace. Configure SAML 2.0 metadata and SCIM provisioning tokens under Security.',
        notify: '214 voters emailed & alerted',
        linearState: 'ACME-418 · Done',
        webhookState: 'Changelog published · 214 notified',
      },
    },
  },
  {
    id: 'webhook',
    title: 'Webhook retry log truncates payloads over 64 KB',
    type: 'bug',
    votes: 89,
    author: '@marcus_j',
    age: '4d',
    linearKey: 'ACME-429',
    replies: {
      under_review: {
        note: 'Reproducing truncation boundary in delivery worker logs when batch event arrays exceed 64 KB.',
        notify: '89 followers notified: Under review',
        linearState: 'ACME-429 · Triage',
        webhookState: 'Slack #eng-alerts delivered',
      },
      planned: {
        note: 'Streaming raw attempt bodies directly from object storage so large payloads render intact.',
        notify: '89 voters notified: Planned',
        linearState: 'ACME-429 · Backlog',
        webhookState: 'Linear issue ACME-429 created',
      },
      in_progress: {
        note: 'Patch verified locally; rolling out paginated log viewer to regional ingestion clusters today.',
        notify: '89 voters notified: In progress',
        linearState: 'ACME-429 · In Progress',
        webhookState: 'GitHub PR 851 active',
      },
      shipped: {
        note: 'Full payload inspection up to 2 MB is now available in every webhook delivery trace.',
        notify: '89 voters emailed & alerted',
        linearState: 'ACME-429 · Done',
        webhookState: 'Changelog published · 89 notified',
      },
    },
  },
  {
    id: 'csv',
    title: 'Scheduled CSV exports drop UTC timezone offsets',
    type: 'friction',
    votes: 54,
    author: '@elena_r',
    age: '6d',
    linearKey: 'ACME-403',
    replies: {
      under_review: {
        note: 'Auditing ISO-8601 formatter across daily and weekly scheduled billing CSV exports.',
        notify: '54 followers notified: Under review',
        linearState: 'ACME-403 · Triage',
        webhookState: 'Slack #product-signals delivered',
      },
      planned: {
        note: 'Scheduled alongside the reporting export cleanup to preserve full RFC 3339 timestamps.',
        notify: '54 voters notified: Planned',
        linearState: 'ACME-403 · Scheduled',
        webhookState: 'Roadmap card synced',
      },
      in_progress: {
        note: 'Testing backward compatibility for downstream warehouse CSV importers before enabling.',
        notify: '54 voters notified: In progress',
        linearState: 'ACME-403 · In Progress',
        webhookState: 'Linear ACME-403 updated',
      },
      shipped: {
        note: 'All scheduled exports now emit ISO-8601 UTC offsets by default, with workspace timezone option.',
        notify: '54 voters emailed & alerted',
        linearState: 'ACME-403 · Done',
        webhookState: 'Changelog published · 54 notified',
      },
    },
  },
];

export function HeroWorkbenchStage() {
  const [selectedId, setSelectedId] = useState<DemoPostId>('sso');
  const [statuses, setStatuses] = useState<Record<DemoPostId, DemoStageStatus>>({
    sso: 'planned',
    webhook: 'in_progress',
    csv: 'under_review',
  });
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    if (interacted) return;
    if (typeof window === 'undefined') return;
    if (navigator.userAgent.includes('jsdom')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cycle: DemoStageStatus[] = ['under_review', 'planned', 'in_progress', 'shipped'];
    const timer = window.setInterval(() => {
      setStatuses((prev) => {
        const cur = prev.sso;
        const next = cycle[(cycle.indexOf(cur) + 1) % cycle.length] ?? 'planned';
        return { ...prev, sso: next };
      });
    }, 3800);
    return () => window.clearInterval(timer);
  }, [interacted]);

  const activePost = DEMO_POSTS.find((p) => p.id === selectedId) ?? DEMO_POSTS[0]!;
  const activeStatus = statuses[activePost.id];
  const activeDetail = activePost.replies[activeStatus];
  const shippedCount = Object.values(statuses).filter((s) => s === 'shipped').length;

  const selectPost = (id: DemoPostId) => {
    setInteracted(true);
    setSelectedId(id);
  };

  const changeStatus = (status: DemoStageStatus) => {
    setInteracted(true);
    setStatuses((prev) => ({ ...prev, [activePost.id]: status }));
  };

  return (
    <div className="tm-stage-wrap">
      <div className="tm-stage-frame" aria-label="Interactive product triage workbench preview">
        {/* Top chrome bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-subtle px-5 py-3 max-sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <BoardAvatar name="Acme Cloud" color="var(--teams-swatch-cobalt)" size="sm" decorative />
            <span className="flex min-w-0 items-center gap-1">
              <span className="truncate text-base font-semibold text-ink">Acme Cloud</span>
              <VerifiedBadge size="sm" />
            </span>
            <span className="rounded-pill border border-line bg-card px-2 py-1 font-mono text-xs text-ink-muted max-sm:hidden">
              /b/acme-cloud/manage
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
            <span className="tm-pill-success rounded-pill px-2 py-0 font-mono text-xs font-semibold tabular-nums">
              {12 + shippedCount} shipped
            </span>
            <span className="text-line-strong max-sm:hidden">·</span>
            <span className="text-brand">Interactive demo</span>
          </div>
        </div>

        {/* Main 2-column workbench body */}
        <div className="tm-stage-grid divide-x divide-line max-md:divide-x-0 max-md:divide-y">
          {/* Left: Ranked Triage Queue */}
          <div className="flex flex-col gap-2 p-5 max-sm:p-4">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Triage queue · most voted</span>
              <span className="text-xs text-ink-muted">Select any post</span>
            </div>
            <div className="flex flex-col gap-2">
              {DEMO_POSTS.map((post) => {
                const isSelected = post.id === activePost.id;
                const st = statuses[post.id];
                return (
                  <button
                    key={post.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectPost(post.id)}
                    className={cx(
                      'flex w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-3 text-left transition-colors duration-120',
                      isSelected
                        ? st === 'shipped'
                          ? 'tm-row-shipped'
                          : 'tm-row-active'
                        : 'border-line bg-card hover:border-line-strong hover:bg-subtle',
                    )}
                  >
                    <span className="flex w-9 shrink-0 flex-col items-center rounded-sm border border-line bg-page py-1 font-mono text-sm font-semibold text-ink tabular-nums">
                      <span>{post.votes}</span>
                      <span className="font-sans text-xs font-normal text-ink-muted">votes</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-base font-semibold text-ink">{post.title}</span>
                      <span className="flex flex-wrap items-center gap-2">
                        <TypePill type={post.type} />
                        <span className="text-xs text-ink-muted">
                          {post.author} · {post.age}
                        </span>
                      </span>
                    </span>
                    <StatusPill status={st} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Status Switcher & Official Team Response */}
          <div className="flex flex-col justify-between gap-4 bg-page p-5 max-sm:p-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Set public status</span>
                <StatusPill status={activeStatus} />
              </div>

              <div role="group" aria-label="Try changing status" className="grid grid-cols-2 gap-2">
                {DEMO_STATUSES.map((item) => {
                  const active = activeStatus === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => changeStatus(item.value)}
                      className={cx(
                        'flex h-8 cursor-pointer items-center justify-center rounded-md border px-2 text-sm font-medium transition-colors duration-120',
                        active
                          ? item.value === 'shipped'
                            ? 'tm-pill-success font-semibold'
                            : 'tm-pill-brand font-semibold'
                          : 'border-line bg-card text-ink-secondary hover:border-line-strong hover:text-ink',
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-md border border-line bg-subtle p-4">
                <div className="mb-2 flex items-center gap-2">
                  <BoardAvatar name="Acme Cloud" color="var(--teams-swatch-cobalt)" size="xs" decorative />
                  <span className="text-sm font-semibold text-ink">Acme Cloud</span>
                  <VerifiedBadge size="sm" />
                  <TeamPill />
                </div>
                <p className="tm-copy m-0 text-sm text-ink-secondary">{activeDetail.note}</p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
              <span>Status event recorded automatically</span>
              <span className="font-mono">{activePost.linearKey}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping telemetry dock beneath stage bezel (never occludes controls) */}
      <div className="tm-stage-floats-inline">
        <div className="tm-float-card flex items-center gap-3 px-4 py-3">
          <span className="tm-pill-success grid size-8 shrink-0 place-items-center rounded-md">
            <Icon name="shield" size={16} />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-xs font-semibold text-ink">Domain verified · Owner authority</span>
            <span className="truncate font-mono text-xs text-ink-muted">_publisense.acme.dev TXT · Verified</span>
          </div>
        </div>

        <div className="tm-float-card flex flex-col gap-2 px-4 py-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Downstream sync</span>
            <span
              className={cx(
                'rounded-pill px-2 py-0 text-xs font-semibold',
                activeStatus === 'shipped' ? 'tm-pill-success' : 'tm-pill-brand',
              )}
            >
              Live
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-ink">
              <span className={activeStatus === 'shipped' ? 'text-success' : 'text-brand'}>
                <Icon name="check-circle" size={14} />
              </span>
              <span className="truncate">{activeDetail.notify}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 font-mono text-ink-secondary">
              <Icon name="arrow-up-right" size={13} />
              <span>{activeDetail.linearState}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <Icon name="bell" size={13} />
            <span className="truncate">{activeDetail.webhookState}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 2. Signal Convergence Diagram (Noise to Signal Architectural Visual)
 * ------------------------------------------------------------------------- */

const SCATTERED_INPUTS = [
  { source: 'Support ticket', title: 'SAML login redirects to 404', tag: 'Bug' },
  { source: 'Community Slack', title: 'Any timeline on Okta SSO?', tag: 'Feature' },
  { source: 'GitHub comment', title: 'Enterprise auth docs outdated', tag: 'Friction' },
  { source: 'Sales call note', title: '3x duplicate SSO requests', tag: 'Duplicate' },
];

const STRUCTURED_OUTCOMES = [
  { title: 'Ranked public roadmap', detail: 'Every vote deduplicated on one thread', icon: 'status-planned' as const, success: false },
  { title: 'Linear & GitHub synced', detail: 'One click export plus automatic status sync', icon: 'code' as const, success: false },
  { title: 'Shipped alerts sent', detail: 'Every voter emailed when status flips to Shipped', icon: 'check-circle' as const, success: true },
];

export function SignalConvergenceArtifact() {
  return (
    <div className="rounded-lg border border-line bg-card p-6 max-sm:p-4">
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
        {/* Left column: Scattered noise */}
        <div className="flex flex-col gap-2 lg:col-span-4">
          <span className="mb-1 font-mono text-xs font-semibold text-ink-muted uppercase">Scattered channels</span>
          {SCATTERED_INPUTS.map((item) => (
            <div key={item.source} className="flex items-center justify-between gap-2 rounded-md border border-line bg-subtle px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink">{item.title}</div>
                <div className="font-mono text-xs text-ink-muted">{item.source}</div>
              </div>
              <span className="shrink-0 rounded-sm border border-line bg-card px-2 py-0 font-mono text-xs text-ink-muted">
                {item.tag}
              </span>
            </div>
          ))}
        </div>

        {/* Mobile vertical indicator */}
        <div className="flex justify-center py-1 text-brand lg:hidden" aria-hidden="true">
          <Icon name="chevron-down" size={18} />
        </div>

        {/* Connector Left -> Center */}
        <div className="hidden justify-center lg:col-span-1 lg:flex" aria-hidden="true">
          <svg viewBox="0 0 64 200" width="64" height="200" className="overflow-visible">
            <path d="M0,25 C32,25 32,100 64,100" className="tm-beam-track" />
            <path d="M0,75 C32,75 32,100 64,100" className="tm-beam-track" />
            <path d="M0,125 C32,125 32,100 64,100" className="tm-beam-track" />
            <path d="M0,175 C32,175 32,100 64,100" className="tm-beam-track" />
            <path d="M0,25 C32,25 32,100 64,100" className="tm-beam-flow" />
            <path d="M0,125 C32,125 32,100 64,100" className="tm-beam-flow" />
          </svg>
        </div>

        {/* Center node: Publisense Board */}
        <div className="lg:col-span-2">
          <div className="tm-node-ring flex flex-col items-center gap-2 rounded-lg border border-line-strong bg-page p-4 text-center">
            <BrandSymbol />
            <div className="flex items-center gap-1">
              <span className="text-sm font-bold text-ink">Publisense</span>
              <VerifiedBadge size="sm" />
            </div>
            <span className="font-mono text-xs text-ink-muted">1 ranked record</span>
            <span className="tm-pill-brand rounded-pill px-2 py-0 font-mono text-xs font-semibold tabular-nums">
              180 votes
            </span>
          </div>
        </div>

        {/* Mobile vertical indicator */}
        <div className="flex justify-center py-1 text-brand lg:hidden" aria-hidden="true">
          <Icon name="chevron-down" size={18} />
        </div>

        {/* Connector Center -> Right */}
        <div className="hidden justify-center lg:col-span-1 lg:flex" aria-hidden="true">
          <svg viewBox="0 0 64 200" width="64" height="200" className="overflow-visible">
            <path d="M0,100 C32,100 32,36 64,36" className="tm-beam-track" />
            <path d="M0,100 L64,100" className="tm-beam-track" />
            <path d="M0,100 C32,100 32,164 64,164" className="tm-beam-track" />
            <path d="M0,100 C32,100 32,36 64,36" className="tm-beam-flow" />
            <path d="M0,100 L64,100" className="tm-beam-flow" />
            <path d="M0,100 C32,100 32,164 64,164" className="tm-beam-flow-success" />
          </svg>
        </div>

        {/* Right column: Structured signal */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          <span className="mb-1 font-mono text-xs font-semibold text-ink-muted uppercase">Verified product signal</span>
          {STRUCTURED_OUTCOMES.map((out) => (
            <div
              key={out.title}
              className={cx(
                'flex items-start gap-3 rounded-md border px-3 py-3',
                out.success ? 'tm-row-shipped' : 'border-line bg-subtle',
              )}
            >
              <span
                className={cx(
                  'mt-0 grid size-7 shrink-0 place-items-center rounded-sm',
                  out.success ? 'tm-pill-success' : 'tm-pill-brand',
                )}
              >
                <Icon name={out.icon} size={15} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">{out.title}</div>
                <div className="text-xs text-ink-secondary">{out.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 3. Domain Ownership Verification Artifact (Work Email Code / DNS TXT)
 * ------------------------------------------------------------------------- */

export function DomainVerifyArtifact() {
  const [method, setMethod] = useState<'email' | 'dns'>('email');
  const [verifiedEmail, setVerifiedEmail] = useState(true);
  const [verifiedDns, setVerifiedDns] = useState(false);
  const baseId = useId();

  const isVerified = method === 'email' ? verifiedEmail : verifiedDns;

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Domain verification method" className="flex gap-1 rounded-md border border-line bg-card p-1">
          <button
            id={`${baseId}-tab-email`}
            type="button"
            role="tab"
            aria-selected={method === 'email'}
            aria-controls={`${baseId}-panel`}
            onClick={() => setMethod('email')}
            className={cx(
              'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-semibold transition-colors duration-120',
              method === 'email' ? 'bg-ink text-card' : 'bg-transparent text-ink-secondary hover:text-ink',
            )}
          >
            Work email code
          </button>
          <button
            id={`${baseId}-tab-dns`}
            type="button"
            role="tab"
            aria-selected={method === 'dns'}
            aria-controls={`${baseId}-panel`}
            onClick={() => setMethod('dns')}
            className={cx(
              'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-semibold transition-colors duration-120',
              method === 'dns' ? 'bg-ink text-card' : 'bg-transparent text-ink-secondary hover:text-ink',
            )}
          >
            DNS TXT record
          </button>
        </div>

        <span className="flex items-center gap-1 text-xs font-medium text-ink-secondary">
          {isVerified ? (
            <>
              <span className="tm-badge-pop inline-flex">
                <VerifiedBadge size="sm" />
              </span>
              <span>Domain verified</span>
            </>
          ) : (
            <span className="font-mono text-ink-muted">Awaiting check</span>
          )}
        </span>
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={method === 'email' ? `${baseId}-tab-email` : `${baseId}-tab-dns`}
        className="flex flex-col gap-3 rounded-md border border-line bg-card p-4"
      >
        {method === 'email' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-xs text-ink-muted">Work email</span>
                <span className="font-mono text-sm font-semibold text-ink">maya@acme.dev</span>
              </div>
              <span className="rounded-sm border border-line bg-subtle px-2 py-1 font-mono text-xs text-ink-secondary">
                acme.dev
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1" aria-label="6-digit verification code 482915">
                {['4', '8', '2', '9', '1', '5'].map((digit, i) => (
                  <span
                    key={i}
                    className="grid size-7 place-items-center rounded-sm border border-line-strong bg-subtle font-mono text-sm font-bold text-ink"
                  >
                    {digit}
                  </span>
                ))}
              </div>
              <Button size="sm" variant={verifiedEmail ? 'secondary' : 'primary'} onClick={() => setVerifiedEmail((v) => !v)}>
                {verifiedEmail ? 'Verified via email' : 'Verify email code'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2 rounded-sm border border-line bg-subtle p-3 font-mono text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Host</span>
                <span className="truncate font-semibold text-ink">_publisense.acme.dev</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Type</span>
                <span className="font-semibold text-ink">TXT</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Value</span>
                <span className="truncate text-ink-secondary">publisense-verify=8f3a9c41e2</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-ink-muted">Free email hosts blocked automatically</span>
              <Button size="sm" variant={verifiedDns ? 'secondary' : 'primary'} onClick={() => setVerifiedDns((v) => !v)}>
                {verifiedDns ? 'DNS record verified' : 'Verify DNS record'}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Live board header preview */}
      <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-card px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <BoardAvatar name="Acme Cloud" color="var(--teams-swatch-cobalt)" size="xs" decorative />
          <span className="truncate text-sm font-semibold text-ink">Acme Cloud</span>
          {isVerified ? (
            <span className="tm-badge-pop inline-flex">
              <VerifiedBadge size="sm" />
            </span>
          ) : null}
        </div>
        {isVerified ? (
          <span className="tm-badge-pop inline-flex">
            <TeamPill />
          </span>
        ) : (
          <span className="text-xs text-ink-muted">Unclaimed</span>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 4. Duplicate Merge + 10-Minute Undo Artifact
 * ------------------------------------------------------------------------- */

export function MergeArtifact() {
  const [merged, setMerged] = useState(false);

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-subtle p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Primary thread</span>
        <StatusPill status="planned" />
      </div>

      {/* Primary post */}
      <div className="flex items-center justify-between gap-3 rounded-md border border-line-strong bg-card px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-base font-semibold text-ink">SSO via SAML 2.0</div>
          <div className="text-xs text-ink-muted">
            {merged ? 'Includes merged followers and context' : 'Original thread by @sarah_chen'}
          </div>
        </div>
        <span
          aria-label="Primary post vote count"
          className={cx(
            'shrink-0 rounded-sm border px-3 py-1 font-mono text-base font-bold tabular-nums transition-colors duration-180',
            merged ? 'tm-pill-success' : 'border-line bg-subtle text-ink',
          )}
        >
          {merged ? '180' : '142'}
        </span>
      </div>

      {/* Duplicate post or merged undo state */}
      {merged ? (
        <div className="tm-row-shipped flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-success">
              <Icon name="check-circle" size={16} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">Merged +38 votes &amp; followers</div>
              <div className="font-mono text-xs text-ink-muted">Undo window active · 10m remaining</div>
            </div>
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
              <div className="truncate text-sm font-medium text-ink">Add Okta / enterprise SAML login</div>
              <div className="text-xs text-ink-muted">Duplicate thread detected</div>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setMerged(true)}>
            Merge duplicates
          </Button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 5. Engineering & Webhook Sync Artifact (Linear, GitHub, Slack, SVG Badge)
 * ------------------------------------------------------------------------- */

type IntegrationTab = 'linear' | 'github' | 'webhooks' | 'badge';

const INTEGRATION_TABS: Array<{ id: IntegrationTab; label: string }> = [
  { id: 'linear', label: 'Linear' },
  { id: 'github', label: 'GitHub' },
  { id: 'webhooks', label: 'Slack & Discord' },
  { id: 'badge', label: 'SVG Badge' },
];

export function IntegrationFlowArtifact() {
  const [tab, setTab] = useState<IntegrationTab>('linear');
  const [badgeFormat, setBadgeFormat] = useState<'markdown' | 'html'>('markdown');
  const [copied, setCopied] = useState(false);
  const baseId = useId();

  const markdownSnippet = '[![Feedback on Publisense](https://publisense.app/badge/acme.svg)](https://publisense.app/b/acme)';
  const htmlSnippet = '<a href="https://publisense.app/b/acme"><img src="https://publisense.app/badge/acme.svg" alt="Feedback on Publisense" height="20"></a>';
  const activeSnippet = badgeFormat === 'markdown' ? markdownSnippet : htmlSnippet;

  const copySnippet = () => {
    setCopied(true);
    void navigator.clipboard?.writeText(activeSnippet).catch(() => {});
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-subtle p-4">
      <div role="tablist" aria-label="Engineering integration showcase" className="scrollbar-none flex gap-1 overflow-x-auto rounded-md border border-line bg-card p-1">
        {INTEGRATION_TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              onClick={() => setTab(item.id)}
              className={cx(
                'cursor-pointer rounded-sm border-0 px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-120',
                selected ? 'bg-ink text-card' : 'bg-transparent text-ink-secondary hover:text-ink',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${tab}`}
        className="flex flex-col gap-3 rounded-md border border-line bg-card p-4"
      >
        {tab === 'linear' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink">Export to Linear · ACME-418</span>
              <span className="tm-pill-brand rounded-pill px-2 py-0 font-mono text-xs font-semibold">Two-way sync</span>
            </div>
            <div className="rounded-sm border border-line bg-subtle p-3 font-mono text-xs text-ink-secondary">
              <div>## [Feature request] SSO via SAML 2.0</div>
              <div className="mt-1 text-ink-muted">Publisense: 214 votes · Planned · @sarah_chen</div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
              <span>Inbound webhook: Done → Shipped</span>
              <span className="font-mono text-success">POST /api/webhook ✓</span>
            </div>
          </>
        ) : tab === 'github' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink">acme/cloud · PR 842</span>
              <span className="tm-pill-success rounded-pill px-2 py-0 font-mono text-xs font-semibold">Merged</span>
            </div>
            <div className="rounded-sm border border-line bg-subtle p-3 font-mono text-xs text-ink-secondary">
              <div>feat(auth): SAML 2.0 assertion &amp; SCIM sync</div>
              <div className="mt-1 text-ink-muted">Closes https://publisense.app/post/8f91…</div>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
              <span>Board post updates automatically</span>
              <StatusPill status="shipped" />
            </div>
          </>
        ) : tab === 'webhooks' ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-ink">#product-signals</span>
              <span className="text-xs text-ink-muted">Slack · Discord · Generic JSON</span>
            </div>
            <div className="rounded-sm border border-line bg-subtle p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">Webhook retry log truncates payloads</span>
                <span className="font-mono text-xs font-semibold text-brand">89 votes</span>
              </div>
              <p className="mt-1 mb-0 text-xs text-ink-secondary">
                Acme Cloud moved status from Under review to In progress · Reply by @maya
              </p>
            </div>
            <div className="text-xs text-ink-muted">Delivered on new posts and every public status change.</div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 132 22" width="132" height="22" role="img" aria-label="feedback: 142 open" className="tm-badge-svg">
                  <rect width="62" height="22" className="tm-badge-label-bg" />
                  <rect x="62" width="70" height="22" className="tm-badge-brand-bg" />
                  <text x="31" y="15" textAnchor="middle" className="tm-badge-text">
                    feedback
                  </text>
                  <text x="97" y="15" textAnchor="middle" className="tm-badge-text">
                    142 open
                  </text>
                </svg>
                <span className="text-xs text-ink-muted">Live SVG counter</span>
              </div>

              <div className="flex gap-1">
                <button
                  type="button"
                  aria-pressed={badgeFormat === 'markdown'}
                  onClick={() => setBadgeFormat('markdown')}
                  className={cx(
                    'cursor-pointer rounded-sm border px-2 py-0 font-mono text-xs',
                    badgeFormat === 'markdown' ? 'border-ink bg-ink text-card' : 'border-line bg-subtle text-ink-secondary',
                  )}
                >
                  MD
                </button>
                <button
                  type="button"
                  aria-pressed={badgeFormat === 'html'}
                  onClick={() => setBadgeFormat('html')}
                  className={cx(
                    'cursor-pointer rounded-sm border px-2 py-0 font-mono text-xs',
                    badgeFormat === 'html' ? 'border-ink bg-ink text-card' : 'border-line bg-subtle text-ink-secondary',
                  )}
                >
                  HTML
                </button>
              </div>
            </div>

            <div className="truncate rounded-sm border border-line bg-subtle px-3 py-2 font-mono text-xs text-ink-secondary">
              {activeSnippet}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-ink-muted">/badge/acme.svg</span>
              <Button size="sm" variant="secondary" onClick={copySnippet}>
                {copied ? 'Copied snippet' : 'Copy snippet'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 6. Company Hub Multi-Product Topology Artifact
 * ------------------------------------------------------------------------- */

const HUB_PRODUCTS = [
  { id: 'editor', name: 'Acme Editor', color: 'var(--teams-swatch-cobalt)', posts: 84, focus: 'Keyboard palette & multi-cursor' },
  { id: 'cli', name: 'Acme CLI', color: 'var(--teams-swatch-slate)', posts: 47, focus: 'Non-interactive JSON output flag' },
  { id: 'cloud', name: 'Acme Cloud', color: 'var(--teams-swatch-emerald)', posts: 116, focus: 'SAML 2.0 SSO & regional residency' },
] as const;

export function CompanyHubArtifact() {
  const [selected, setSelected] = useState<(typeof HUB_PRODUCTS)[number]['id']>('cloud');
  const active = HUB_PRODUCTS.find((p) => p.id === selected) ?? HUB_PRODUCTS[2];

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-subtle p-4">
      {/* Parent Hub Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line-strong bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Icon name="building" size={16} />
          <span className="truncate text-sm font-bold text-ink">Acme Inc. Hub</span>
          <VerifiedBadge size="sm" />
        </div>
        <div className="flex items-center gap-1 font-mono text-xs text-ink-muted">
          <span>acme.dev</span>
          <span>·</span>
          <span>acmecloud.io</span>
        </div>
      </div>

      {/* SVG Topology Connector */}
      <div className="hidden justify-center px-6 sm:flex" aria-hidden="true">
        <svg viewBox="0 0 360 28" width="100%" height="28" preserveAspectRatio="none">
          <path d="M180,0 V14 H60 V28" className="tm-beam-track" />
          <path d="M180,0 V28" className="tm-beam-track" />
          <path d="M180,0 V14 H300 V28" className="tm-beam-track" />
          <path
            d={selected === 'editor' ? 'M180,0 V14 H60 V28' : selected === 'cli' ? 'M180,0 V28' : 'M180,0 V14 H300 V28'}
            className="tm-beam-flow"
          />
        </svg>
      </div>

      {/* Child Product Boards */}
      <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1">
        {HUB_PRODUCTS.map((prod) => {
          const isCurrent = prod.id === selected;
          return (
            <button
              key={prod.id}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => setSelected(prod.id)}
              className={cx(
                'flex cursor-pointer items-center gap-2 rounded-md border p-2 text-left transition-colors duration-120',
                isCurrent ? 'tm-row-active' : 'border-line bg-card hover:border-line-strong',
              )}
            >
              <BoardAvatar name={prod.name} color={prod.color} size="sm" decorative />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-ink">{prod.name}</div>
                <div className="font-mono text-xs text-ink-muted tabular-nums">{prod.posts} posts</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Shared Team & Permissions Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-card px-3 py-2 text-xs">
        <span className="truncate text-ink-secondary">
          <strong className="font-semibold text-ink">{active.name}:</strong> {active.focus}
        </span>
        <span className="shrink-0 font-mono text-ink-muted">Owner · Admin · Member</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 7. Interactive 5-Stage Lifecycle Stepper (Close the Loop Band)
 * ------------------------------------------------------------------------- */

interface LifecycleStage {
  status: PostStatus;
  label: string;
  pct: number;
  boardEffect: string;
  customerEffect: string;
  teamEffect: string;
}

const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    status: 'open',
    label: 'Open',
    pct: 20,
    boardEffect: 'Community submits a bug, friction note, or request; duplicates merge into one ranked counter.',
    customerEffect: 'Anyone hitting the same edge case upvotes and auto-follows the thread in one click.',
    teamEffect: 'Lands at the top of your Triage inbox sorted by votes without cluttering Slack.',
  },
  {
    status: 'under_review',
    label: 'Under review',
    pct: 40,
    boardEffect: 'Signals to customers that your product team has seen the thread and is scoping impact.',
    customerEffect: 'Followers see an official status event on the timeline instead of filing duplicates.',
    teamEffect: 'Teammates can export a Markdown issue straight to Linear, GitHub Issues, or Jira.',
  },
  {
    status: 'planned',
    label: 'Planned',
    pct: 60,
    boardEffect: 'Automatically appears on your public Roadmap tab alongside your official team note.',
    customerEffect: 'Voters receive an update showing the request is committed on your roadmap.',
    teamEffect: 'Product leads pin an official response as the authoritative source of truth.',
  },
  {
    status: 'in_progress',
    label: 'In progress',
    pct: 80,
    boardEffect: 'Moves into the active In Progress column on your board and company hub.',
    customerEffect: 'Followers see live build momentum linked to active engineering work.',
    teamEffect: 'Inbound webhooks transition posts automatically when PRs open or Linear tickets start.',
  },
  {
    status: 'shipped',
    label: 'Shipped',
    pct: 100,
    boardEffect: 'Moves to your public Changelog with its emerald Shipped pill and release summary.',
    customerEffect: 'Every single voter and follower receives a Shipped alert with one-click unsubscribe.',
    teamEffect: 'Closed feedback loop drives adoption on launch day and proves your team listens.',
  },
];

export function LifecycleExplorer() {
  const [index, setIndex] = useState(4);
  const current = LIFECYCLE_STAGES[index] ?? LIFECYCLE_STAGES[0]!;
  const isShipped = current.status === 'shipped';

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-line bg-card p-6 max-sm:p-4">
      <div className="flex flex-col gap-3">
        <div role="tablist" aria-label="Feedback status lifecycle" className="grid grid-cols-5 gap-2 max-md:grid-cols-2 max-sm:grid-cols-1">
          {LIFECYCLE_STAGES.map((stage, i) => {
            const active = i === index;
            return (
              <button
                key={stage.status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIndex(i)}
                className={cx(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors duration-120',
                  active
                    ? stage.status === 'shipped'
                      ? 'tm-pill-success font-semibold'
                      : 'tm-pill-brand font-semibold'
                    : 'border-line bg-subtle text-ink-secondary hover:border-line-strong hover:text-ink',
                )}
              >
                <span className="text-sm">{stage.label}</span>
                <span className="font-mono text-xs opacity-80">0{i + 1}</span>
              </button>
            );
          })}
        </div>

        <div className="tm-progress-track" aria-hidden="true">
          <div
            className="tm-progress-fill"
            style={
              {
                '--tm-progress': `${current.pct}%`,
                '--tm-progress-color': isShipped ? 'var(--success)' : 'var(--brand)',
              } as CSSProperties
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1" aria-live="polite">
        <div className="flex flex-col gap-2 rounded-md border border-line bg-subtle p-4">
          <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Public board state</span>
          <div className="flex items-center gap-2">
            <StatusPill status={current.status} />
          </div>
          <p className="tm-copy m-0 text-sm text-ink-secondary">{current.boardEffect}</p>
        </div>

        <div className="flex flex-col gap-2 rounded-md border border-line bg-subtle p-4">
          <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Customer notification</span>
          <span className="text-sm font-semibold text-ink">
            {isShipped ? 'Shipped digest & instant alert' : 'Timeline & follower notification'}
          </span>
          <p className="tm-copy m-0 text-sm text-ink-secondary">{current.customerEffect}</p>
        </div>

        <div className="flex flex-col gap-2 rounded-md border border-line bg-subtle p-4">
          <span className="font-mono text-xs font-semibold text-ink-muted uppercase">Team control</span>
          <span className="text-sm font-semibold text-ink">Verified role &amp; webhook event</span>
          <p className="tm-copy m-0 text-sm text-ink-secondary">{current.teamEffect}</p>
        </div>
      </div>
    </div>
  );
}
