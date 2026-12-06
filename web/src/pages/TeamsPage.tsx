import { useId, useState } from 'react';
import { Link } from 'react-router';
import { useClaim } from '../claim/ClaimDialog';
import { usePageTitle } from '../lib/usePageTitle';
import {
  CompanyHubArtifact,
  DomainVerifyArtifact,
  HeroWorkbenchStage,
  IntegrationFlowArtifact,
  LifecycleExplorer,
  MergeArtifact,
  Reveal,
  SignalConvergenceArtifact,
  SpotlightCard,
} from '../teams/TeamsArtifacts';
import { Button, Icon } from '../ui';

const GOVERNANCE_SPECS = [
  {
    num: '01',
    title: 'Free to claim forever',
    body: 'Claiming your product board, replying as your verified team, and publishing a public roadmap never sit behind a paywall or per-seat gate.',
  },
  {
    num: '02',
    title: 'Database-enforced permissions',
    body: 'Postgres Row-Level Security and security-definer RPCs verify Owner, Admin, and Member roles on every mutation and leave an audit trail.',
  },
  {
    num: '03',
    title: 'Ownership dispute protection',
    body: 'Domain checks block shared email providers, and contested claims route straight to Publisense staff review—never the incumbent team.',
  },
  {
    num: '04',
    title: 'Zero ad tracking or dark patterns',
    body: 'No third-party ad pixels, cross-site trackers, or gated login walls blocking customers from reading what you plan to build next.',
  },
  {
    num: '05',
    title: 'Open RSS & Atom feeds',
    body: 'Every board exposes live RSS/Atom feeds for feedback and changelogs alongside an embeddable SVG badge showing open request counts.',
  },
  {
    num: '06',
    title: 'Complete data portability',
    body: 'Export issue summaries for Linear, GitHub, Jira, or Notion at any time, or release ownership back to unclaimed with zero lock-in.',
  },
] as const;

const CLAIM_STEPS = [
  {
    step: '01',
    title: 'Find or add your product',
    body: 'Search live boards or paste your website or GitHub repository URL. Publisense automatically pulls your product name, tagline, and mark.',
  },
  {
    step: '02',
    title: 'Prove domain ownership',
    body: 'Verify control with a six-digit code sent to your work email or by adding a single TXT record to your DNS zone. Shared webmail hosts are excluded.',
  },
  {
    step: '03',
    title: 'Triage, sync, and ship',
    body: 'Reply with your verified team badge, merge duplicate requests, connect Slack or Linear webhooks, and notify every voter when you ship.',
  },
] as const;

const TEAM_FAQS = [
  {
    id: 'cost',
    question: 'Does claiming our product board cost anything?',
    answer:
      'No. Claiming your board, verifying your domain, inviting teammates, publishing roadmaps and changelogs, and connecting Slack, Discord, GitHub, or Linear webhooks are free.',
  },
  {
    id: 'existing-posts',
    question: 'What happens if users already posted feedback before we claimed?',
    answer:
      'Every existing post, vote, and comment stays intact. Once you verify domain ownership, your team unlocks official replies, status transitions, duplicate merging, and triage controls over that exact history.',
  },
  {
    id: 'multi-product',
    question: 'We ship multiple products—can one team manage all of them?',
    answer:
      'Yes. Verified Company Hubs group all boards under your corporate domains so Owners, Admins, and Members manage every product from one shared team roster and unified inbox.',
  },
  {
    id: 'teammates',
    question: 'How do teammates join after we verify our domain?',
    answer:
      'Admins can add teammates directly or review domain-verified join requests inside Manage. Only people with verified access join your roster, with clear Owner, Admin, and Member permissions.',
  },
] as const;

/**
 * `/teams`: editorial marketing landing page for product teams and businesses.
 */
export function TeamsPage() {
  usePageTitle('Publisense for Teams · Turn public feedback into shipped work', { full: true });
  const { openClaim } = useClaim();
  const [openFaq, setOpenFaq] = useState<string | null>('cost');
  const faqBaseId = useId();

  return (
    <div className="tm-page">
      {/* 1. Hero + Interactive Workbench Stage */}
      <section aria-labelledby="page-title" className="tm-hero border-b border-line">
        <div className="tm-hero-backdrop" aria-hidden="true" />
        <div className="tm-container relative z-1 flex flex-col items-center text-center">
          <p className="tm-eyebrow mb-4">Publisense for teams</p>
          <h1 id="page-title" className="tm-display max-w-hero">
            Turn public feedback into <span className="text-brand">shipped</span> momentum.
          </h1>
          <p className="tm-hero-sub mt-5">
            Claim your product board for free with verified domain ownership. Triage ranked demand, sync straight to Linear and GitHub, and notify every voter the moment it ships.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => openClaim()}>Claim your product</Button>
            <Link
              to="/"
              className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-line-strong bg-card px-4 text-base font-semibold whitespace-nowrap text-ink no-underline transition-colors duration-120 hover:bg-subtle"
            >
              Browse live boards
            </Link>
          </div>

          <ul
            aria-label="Key platform assurances"
            className="m-0 mt-6 flex list-none flex-wrap items-center justify-center gap-x-5 gap-y-2 p-0 text-sm text-ink-muted"
          >
            <li className="flex items-center gap-2">
              <Icon name="shield" size={14} />
              <span>Domain-verified teams</span>
            </li>
            <li aria-hidden="true" className="text-line-strong max-sm:hidden">
              ·
            </li>
            <li className="flex items-center gap-2">
              <Icon name="check-circle" size={14} />
              <span>Free to claim &amp; reply</span>
            </li>
            <li aria-hidden="true" className="text-line-strong max-sm:hidden">
              ·
            </li>
            <li className="flex items-center gap-2">
              <Icon name="code" size={14} />
              <span>Linear, GitHub &amp; Slack sync</span>
            </li>
          </ul>

          <div className="w-full text-left">
            <HeroWorkbenchStage />
          </div>
        </div>
      </section>

      {/* 2. From Noise to Signal */}
      <section aria-labelledby="teams-signal-heading" className="tm-band">
        <div className="tm-container flex flex-col gap-7">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex max-w-hero-lede flex-col gap-3">
                <p className="tm-eyebrow">From noise to signal</p>
                <h2 id="teams-signal-heading" className="tm-section-title">
                  Stop burying product demand in private inboxes.
                </h2>
              </div>
              <p className="tm-section-sub">
                Customers already talk about bugs and missing features across DMs, support queues, and social threads. Publisense consolidates every signal into one public, deduplicated ledger ranked by real users.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <SignalConvergenceArtifact />
          </Reveal>
        </div>
      </section>

      {/* 3. Interactive Capabilities Showcase */}
      <section aria-labelledby="teams-capabilities-heading" className="tm-band pt-0">
        <div className="tm-container flex flex-col gap-7">
          <Reveal>
            <div className="flex max-w-hero-lede flex-col gap-3">
              <p className="tm-eyebrow">Verified team operations</p>
              <h2 id="teams-capabilities-heading" className="tm-section-title">
                Built for how product and engineering teams actually ship.
              </h2>
              <p className="tm-section-sub">
                Every control inside Manage maps directly to real product workflows—try each interactive surface below.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-6 max-lg:grid-cols-1">
            <Reveal delayMs={40}>
              <SpotlightCard as="article" className="h-full p-6 max-sm:p-4">
                <div className="mb-5 flex flex-col gap-2">
                  <span className="font-mono text-xs font-semibold text-brand uppercase">01 · Domain verification</span>
                  <h3 className="m-0 text-xl font-bold text-ink">Prove ownership in under a minute</h3>
                  <p className="m-0 text-base text-ink-secondary">
                    Verify with a work email code or a DNS TXT record on your domain. Unlock official Team badges, pinned responses, and verified status authority.
                  </p>
                </div>
                <DomainVerifyArtifact />
              </SpotlightCard>
            </Reveal>

            <Reveal delayMs={100}>
              <SpotlightCard as="article" className="h-full p-6 max-sm:p-4">
                <div className="mb-5 flex flex-col gap-2">
                  <span className="font-mono text-xs font-semibold text-brand uppercase">02 · Smart triage &amp; merge</span>
                  <h3 className="m-0 text-xl font-bold text-ink">Keep one crisp source of truth</h3>
                  <p className="m-0 text-base text-ink-secondary">
                    Fold duplicate requests into one canonical thread—combining every vote and follower—with a built-in 10-minute undo safety net if anything changes.
                  </p>
                </div>
                <MergeArtifact />
              </SpotlightCard>
            </Reveal>

            <Reveal delayMs={40}>
              <SpotlightCard as="article" className="h-full p-6 max-sm:p-4">
                <div className="mb-5 flex flex-col gap-2">
                  <span className="font-mono text-xs font-semibold text-brand uppercase">03 · Engineering sync</span>
                  <h3 className="m-0 text-xl font-bold text-ink">Connected to your delivery stack</h3>
                  <p className="m-0 text-base text-ink-secondary">
                    Export pre-filled issues to Linear, GitHub, or Markdown, stream updates to Slack and Discord, and embed a live open-count SVG badge in your docs.
                  </p>
                </div>
                <IntegrationFlowArtifact />
              </SpotlightCard>
            </Reveal>

            <Reveal delayMs={100}>
              <SpotlightCard as="article" className="h-full p-6 max-sm:p-4">
                <div className="mb-5 flex flex-col gap-2">
                  <span className="font-mono text-xs font-semibold text-brand uppercase">04 · Company hubs</span>
                  <h3 className="m-0 text-xl font-bold text-ink">Unify every product under one roof</h3>
                  <p className="m-0 text-base text-ink-secondary">
                    Group multiple boards into a verified Company Hub. One Owner, Admin, and Member roster spans every product with instant join-request triage.
                  </p>
                </div>
                <CompanyHubArtifact />
              </SpotlightCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Close the Loop Interactive Tonal Band */}
      <section aria-labelledby="teams-lifecycle-heading" className="tm-band tm-band-tonal">
        <div className="tm-container flex flex-col gap-7">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex max-w-hero-lede flex-col gap-3">
                <p className="tm-eyebrow">Close the feedback loop</p>
                <h2 id="teams-lifecycle-heading" className="tm-section-title">
                  One status change powers your roadmap, changelog, and launch alerts.
                </h2>
              </div>
              <p className="tm-section-sub">
                Step through the lifecycle below to see what customers and teammates experience at every stage.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <LifecycleExplorer />
          </Reveal>
        </div>
      </section>

      {/* 5. Trust & Architectural Governance Grid */}
      <section aria-labelledby="teams-governance-heading" className="tm-band">
        <div className="tm-container flex flex-col gap-7">
          <Reveal>
            <div className="flex max-w-hero-lede flex-col gap-3">
              <p className="tm-eyebrow">Built to earn trust</p>
              <h2 id="teams-governance-heading" className="tm-section-title">
                Transparent governance, zero lock-in.
              </h2>
              <p className="tm-section-sub">
                Designed so both product makers and skeptical customers can rely on the public record without trackers or paywalls.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <div className="tm-spec-grid">
              {GOVERNANCE_SPECS.map((item) => (
                <div key={item.num} className="tm-spec-cell flex flex-col gap-2">
                  <span className="font-mono text-xs font-semibold text-brand">{item.num}</span>
                  <h3 className="m-0 text-md font-bold text-ink">{item.title}</h3>
                  <p className="m-0 text-sm tm-copy text-ink-secondary">{item.body}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. Three-Step Claim Walkthrough */}
      <section aria-labelledby="teams-walkthrough-heading" className="tm-band pt-0">
        <div className="tm-container flex flex-col gap-7">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex max-w-hero-lede flex-col gap-3">
                <p className="tm-eyebrow">Start in minutes</p>
                <h2 id="teams-walkthrough-heading" className="tm-section-title">
                  Go live without changing your sprint workflow.
                </h2>
              </div>
              <Button variant="secondary" onClick={() => openClaim()}>
                Claim your product
              </Button>
            </div>
          </Reveal>

          <div className="grid grid-cols-3 gap-6 max-lg:grid-cols-1">
            {CLAIM_STEPS.map((item, idx) => (
              <Reveal key={item.step} delayMs={idx * 60}>
                <div className="flex h-full flex-col gap-3 rounded-lg border border-line bg-card p-6">
                  <span className="tm-pill-brand inline-flex size-8 items-center justify-center rounded-md font-mono text-xs font-bold">
                    {item.step}
                  </span>
                  <h3 className="m-0 text-lg font-bold text-ink">{item.title}</h3>
                  <p className="m-0 text-base tm-copy text-ink-secondary">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ Accordion + Elevated Final CTA */}
      <section aria-labelledby="teams-faq-heading" className="tm-band pt-0">
        <div className="tm-container flex flex-col gap-10">
          <div className="grid grid-cols-12 gap-8 max-lg:grid-cols-1">
            <div className="col-span-5 flex flex-col gap-3 max-lg:col-span-1">
              <p className="tm-eyebrow">Questions</p>
              <h2 id="teams-faq-heading" className="tm-section-title">
                Common questions from product teams.
              </h2>
              <p className="tm-section-sub">
                Everything you need to know about domain verification, team permissions, and multi-product hubs.
              </p>
            </div>

            <div className="col-span-7 flex flex-col divide-y divide-line rounded-lg border border-line bg-card max-lg:col-span-1">
              {TEAM_FAQS.map((item) => {
                const isOpen = openFaq === item.id;
                const panelId = `${faqBaseId}-faq-${item.id}`;
                return (
                  <div key={item.id} className="px-6 py-4 max-sm:px-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaq(isOpen ? null : item.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent p-0 text-left text-md font-semibold text-ink transition-colors duration-120 hover:text-brand"
                    >
                      <span>{item.question}</span>
                      <span className="tm-faq-chevron shrink-0 text-ink-muted" data-open={isOpen ? 'true' : 'false'}>
                        <Icon name="chevron-down" size={18} />
                      </span>
                    </button>
                    {isOpen ? (
                      <div id={panelId} className="mt-3 text-base tm-copy text-ink-secondary">
                        {item.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <Reveal>
            <div className="tm-cta-card flex flex-col items-center text-center">
              <p className="tm-eyebrow mb-3">Ready when your team is</p>
              <h2 className="tm-section-title max-w-hero-lede">
                Give your users a direct line to what ships next.
              </h2>
              <p className="tm-section-sub mt-4">
                Claim your product board in minutes, verify your domain, and turn scattered feedback into visible shipped releases.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Button onClick={() => openClaim()}>Claim your product</Button>
                <Link
                  to="/"
                  className="inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-card px-4 text-base font-semibold whitespace-nowrap text-ink no-underline transition-colors duration-120 hover:bg-subtle"
                >
                  Browse live boards
                </Link>
                <Link
                  to="/about"
                  className="inline-flex h-8 items-center justify-center rounded-md px-3 text-base font-semibold whitespace-nowrap text-ink-secondary no-underline transition-colors duration-120 hover:bg-subtle hover:text-ink"
                >
                  Read how Publisense works
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
