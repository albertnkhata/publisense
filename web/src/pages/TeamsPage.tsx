import { Link } from 'react-router';
import { useClaim } from '../claim/ClaimDialog';
import { usePageTitle } from '../lib/usePageTitle';
import { HeroBoardStage, OwnershipPlate, Reveal, StackAndHubShowcase, TriagePlate } from '../teams/TeamsVisuals';
import { Button } from '../ui';

const PLATFORM_FACTS = [
  {
    title: 'Free to claim',
    body: 'Verify your domain, reply as your team, and publish a roadmap with no per-seat gate.',
  },
  {
    title: 'Database-enforced roles',
    body: 'Postgres Row-Level Security verifies Owner, Admin, and Member permissions on every write.',
  },
  {
    title: 'Zero ad tracking',
    body: 'No third-party pixels, cross-site trackers, or login walls hiding your public roadmap.',
  },
  {
    title: 'Open feeds & portability',
    body: 'Native RSS/Atom feeds, embeddable SVG badges, Markdown issue export, and clean ownership release.',
  },
] as const;

/**
 * `/teams`: editorial marketing landing page for product teams and businesses.
 */
export function TeamsPage() {
  usePageTitle('Publisense for Teams · Listen in public. Ship what matters.', { full: true });
  const { openClaim } = useClaim();

  return (
    <div className="tp-page">
      {/* Beat 1: Open Hero + Single Calm Product Stage */}
      <section aria-labelledby="page-title" className="tp-hero">
        <div className="tp-hero-light" aria-hidden="true" />
        <div className="tp-container relative z-1 flex flex-col items-center text-center">
          <h1 id="page-title" className="tp-display max-w-hero">
            Listen in public.
            <br />
            <span className="text-brand">Ship</span> what matters.
          </h1>
          <p className="tp-hero-lede mt-5">
            Claim your product’s board with your domain. Triage ranked demand, sync to Linear and GitHub, and notify every voter the moment it ships.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => openClaim()}>Claim your product</Button>
            <Link
              to="/"
              className="inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-card px-4 text-base font-semibold whitespace-nowrap text-ink no-underline transition-colors duration-120 hover:bg-subtle"
            >
              Browse boards
            </Link>
          </div>

          <div className="w-full text-left">
            <HeroBoardStage />
          </div>
        </div>
      </section>

      {/* Beat 2: Verified Ownership */}
      <section aria-labelledby="teams-ownership-heading" className="tp-beat">
        <div className="tp-container">
          <Reveal>
            <div className="tp-split">
              <div className="flex flex-col gap-4">
                <h2 id="teams-ownership-heading" className="tp-heading">
                  Prove ownership once.{' '}
                  <span className="tp-heading-muted">Speak with authority everywhere.</span>
                </h2>
                <p className="tp-copy">
                  Verify control of your product’s domain with a work email code or a DNS TXT record—shared email hosts are excluded automatically. Every official reply carries your verified badge, and contested claims go straight to platform review.
                </p>
                <p className="m-0 font-mono text-xs text-ink-muted">Work email · DNS TXT · Audit trail</p>
              </div>
              <OwnershipPlate />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Beat 3: Triage to Shipped */}
      <section aria-labelledby="teams-triage-heading" className="tp-beat">
        <div className="tp-container">
          <Reveal>
            <div className="tp-split-flip">
              <TriagePlate />
              <div className="flex flex-col gap-4">
                <h2 id="teams-triage-heading" className="tp-heading">
                  From raw signal to shipped.{' '}
                  <span className="tp-heading-muted">Without losing a single voter.</span>
                </h2>
                <p className="tp-copy">
                  Fold duplicate threads into one canonical vote count with a 10-minute undo safety net. Moving a post to Shipped updates your public Changelog and emails everyone who upvoted or followed it.
                </p>
                <p className="m-0 font-mono text-xs text-ink-muted">Ranked inbox · Merge with undo · Shipped alerts</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Beat 4: Stack & Company Hubs */}
      <section aria-labelledby="teams-stack-heading" className="tp-beat">
        <div className="tp-container flex flex-col gap-8">
          <Reveal>
            <div className="flex max-w-hero-lede flex-col gap-4">
              <h2 id="teams-stack-heading" className="tp-heading">
                Built for engineering velocity.{' '}
                <span className="tp-heading-muted">Right inside your stack.</span>
              </h2>
              <p className="tp-copy">
                Push ranked demand straight into Linear or GitHub, stream triage activity to Slack and Discord, and unify multi-product suites under one Company Hub.
              </p>
            </div>
          </Reveal>

          <Reveal>
            <StackAndHubShowcase />
          </Reveal>
        </div>
      </section>

      {/* Beat 5: Quiet Hairline Ledger + Minimal Closing CTA */}
      <section aria-label="Platform principles" className="tp-container">
        <Reveal>
          <dl className="tp-ledger m-0">
            {PLATFORM_FACTS.map((fact) => (
              <div key={fact.title} className="tp-ledger-item flex flex-col gap-2">
                <dt className="text-base font-semibold text-ink">{fact.title}</dt>
                <dd className="m-0 text-sm text-ink-secondary">{fact.body}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <section aria-labelledby="teams-closing-heading" className="tp-closing">
        <div className="tp-closing-light" aria-hidden="true" />
        <div className="tp-container relative z-1 flex flex-col items-center text-center">
          <Reveal>
            <div className="flex flex-col items-center">
              <h2 id="teams-closing-heading" className="tp-heading max-w-hero-lede">
                Ready when your team is.
              </h2>
              <p className="tp-copy mt-3 max-w-hero-lede">
                Claim your product board in minutes and turn public feedback into visible releases.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <Button onClick={() => openClaim()}>Claim your product</Button>
                <Link
                  to="/about"
                  className="text-sm font-semibold text-ink-secondary no-underline transition-colors duration-120 hover:text-ink"
                >
                  How Publisense works →
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
