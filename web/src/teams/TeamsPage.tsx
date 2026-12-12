import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useClaim } from '../claim/ClaimDialog';
import { cx } from '../lib/cx';
import { usePageTitle } from '../lib/usePageTitle';
import { LandingFooter } from '../pages/LandingPage';
import { BrandSymbol } from '../shell/BrandMark';
import { Icon, type IconName } from '../ui';
import { HeroDemo } from './HeroDemo';
import { ClaimMock, CompanyMock, ShipMock, SoloMock, StartupMock, TriageMock } from './mocks';
import { usePauseOffscreen, useReducedMotion, useReveal, useScrolledPast, useSpotlight } from './motion';
import './teams.css';

/*
 * /teams: marketing landing page for product teams (copy: landing copy draft v1,
 * sections 1-13, first headline option wherever there were several).
 *
 * Lazy-loaded from App.tsx, so this file, its mocks and teams.css ship in their
 * own chunk. Everything marked <Placeholder> is undecided in the copy and is
 * shown on purpose so it cannot ship unnoticed.
 */

// ------------------------------------------------------------------ CTAs

const BTN_BASE =
  'tm-btn inline-flex items-center justify-center gap-2 rounded-md border font-semibold whitespace-nowrap no-underline select-none';
const BTN = {
  primary: `${BTN_BASE} border-transparent bg-brand text-on-brand hover:bg-brand-hover`,
  secondary: `${BTN_BASE} border-line-strong bg-card text-ink hover:bg-subtle`,
  ghost: `${BTN_BASE} border-transparent bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink`,
} as const;
const SIZE = { sm: 'h-7 px-3 text-sm', md: 'h-8 px-4 text-base' } as const;

type Variant = keyof typeof BTN;

/** "Claim your board": there is no claim route, so this opens the in-app claim flow (product picker). */
function ClaimButton({ variant = 'primary', size = 'md', children = 'Claim your board' }: { variant?: Variant; size?: 'sm' | 'md'; children?: ReactNode }) {
  const { openClaim } = useClaim();
  return (
    <button type="button" onClick={() => openClaim()} className={cx(BTN[variant], SIZE[size])}>
      {children}
      <span className="tm-arrow" aria-hidden="true">
        →
      </span>
    </button>
  );
}

/** "Find your product": the existing /search route. */
function FindLink({ variant = 'secondary', size = 'md', children = 'Find your product' }: { variant?: Variant; size?: 'sm' | 'md'; children?: ReactNode }) {
  return (
    <Link to="/search" className={cx(BTN[variant], SIZE[size])}>
      {children}
    </Link>
  );
}

// --------------------------------------------------------------- helpers

/** An undecided line in the copy, drawn as a dashed note so it is never mistaken for final copy. */
function Placeholder({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="note" className={cx('tm-placeholder rounded-md px-4 py-3 text-left text-sm', className)}>
      <span className="font-semibold text-warning">Placeholder: </span>
      {children}
    </div>
  );
}

function Section({ id, children, className, label }: { id?: string; children: ReactNode; className?: string; label?: string }) {
  return (
    <section id={id} aria-label={label} className={cx('mx-auto w-full max-w-landing px-7 py-10 max-sm:px-4 max-sm:py-9', className)}>
      {children}
    </section>
  );
}

function Heading({ children, sub, center = true, id }: { children: ReactNode; sub?: ReactNode; center?: boolean; id?: string }) {
  return (
    <div className={cx('tm-reveal mb-8 flex flex-col gap-3', center && 'items-center text-center')}>
      <h2 id={id} className="m-0 max-w-hero text-2xl font-bold text-ink">
        {children}
      </h2>
      {sub ? <p className="m-0 max-w-hero-lede text-lg text-ink-secondary">{sub}</p> : null}
    </div>
  );
}

// ------------------------------------------------------------ 0. nav

function TeamsNav() {
  const scrolled = useScrolledPast(20);
  return (
    <header className={cx('tm-nav', scrolled && 'is-scrolled')}>
      <div className="mx-auto flex h-10 w-full max-w-landing items-center gap-5 px-7 max-sm:gap-2 max-sm:px-4">
        <Link to="/" aria-label="Publisense home" className="flex shrink-0 items-center gap-2 text-md font-bold text-ink no-underline">
          <BrandSymbol />
          <span>Publisense</span>
        </Link>
        <nav aria-label="On this page" className="flex items-center gap-5 text-sm max-md:hidden">
          <a href="#how" className="tm-link text-ink-secondary hover:text-ink">
            How it works
          </a>
          <a href="#features" className="tm-link text-ink-secondary hover:text-ink">
            Features
          </a>
          <a href="#faq" className="tm-link text-ink-secondary hover:text-ink">
            FAQ
          </a>
        </nav>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <span className="max-sm:hidden">
            <FindLink variant="ghost" size="sm" />
          </span>
          <ClaimButton size="sm" />
        </span>
      </div>
    </header>
  );
}

// ---------------------------------------------------- 1. announcement bar

function AnnouncementBar() {
  return (
    <div className="border-b border-line bg-subtle">
      <p className="m-0 mx-auto flex max-w-landing flex-wrap items-center justify-center gap-2 px-4 py-2 text-center text-sm text-ink-secondary">
        <span className="font-semibold text-ink">New:</span> Verified teams can now reply in their own team voice.
        <a href="#features" className="tm-link tm-arrow-host font-semibold text-brand">
          See how <span className="tm-arrow" aria-hidden="true">→</span>
        </a>
      </p>
    </div>
  );
}

// --------------------------------------------------------------- 2. hero

function Hero() {
  return (
    <section aria-labelledby="teams-hero-title" className="tm-hero overflow-hidden">
      <div className="tm-hero-dots" aria-hidden="true" />
      <div className="tm-hero-glow" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-landing flex-col items-center gap-9 px-7 pt-10 pb-10 text-center max-sm:px-4 max-sm:pt-9">
        <div className="flex flex-col items-center gap-5">
          <h1 id="teams-hero-title" className="tm-reveal m-0 max-w-hero text-hero font-bold text-ink">
            Your users are already talking. Answer them in public.
          </h1>
          <p className="tm-reveal m-0 max-w-hero-lede text-hero-lede text-ink-secondary" style={{ '--i': 1 } as CSSProperties}>
            Publisense gives every product a public feedback board where users post bugs and feature requests, upvote what matters, and watch
            your team take it from Under review to Shipped.
          </p>
          <div className="tm-reveal flex flex-wrap items-center justify-center gap-3" style={{ '--i': 2 } as CSSProperties}>
            <ClaimButton />
            <FindLink />
          </div>
          <div className="tm-reveal flex flex-col items-center gap-3" style={{ '--i': 3 } as CSSProperties}>
            <p className="m-0 text-sm text-ink-muted">Verify with your work email in about a minute. No install.</p>
            <Placeholder className="max-w-hero-lede">confirm &ldquo;free&rdquo; once pricing is decided.</Placeholder>
          </div>
        </div>
        <div className="tm-reveal w-full" style={{ '--i': 4 } as CSSProperties}>
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------- 3. logo wall

function LogoTile() {
  return (
    <span className="tm-tile mx-2 flex shrink-0 items-center gap-2 rounded-md border border-line bg-subtle px-4">
      <span className="size-6 shrink-0 rounded-sm bg-elevated" />
      <span className="h-1 flex-1 rounded-pill bg-elevated" />
    </span>
  );
}

function MarqueeRow({ reverse = false }: { reverse?: boolean }) {
  // Two identical halves, so translating the track by -50% loops seamlessly.
  return (
    <div className="tm-marquee py-2">
      <div className={cx('tm-track', reverse && 'is-reverse')}>
        {Array.from({ length: 20 }, (_, i) => (
          <LogoTile key={i} />
        ))}
      </div>
    </div>
  );
}

function LogoWall() {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
    <Section label="Boards on Publisense" className="pt-7">
      <Heading sub="Boards for AI coding agents, dev tools and the apps people live in.">Feedback for the tools builders use every day</Heading>
      <div ref={ref} className="tm-reveal tm-fade-x" aria-hidden="true">
        <MarqueeRow />
        <MarqueeRow reverse />
      </div>
      <Placeholder className="tm-reveal mx-auto mt-6 max-w-hero-lede">
        show real board logos from live boards, labelled &ldquo;Boards on Publisense&rdquo;, not &ldquo;Customers&rdquo;, until teams have
        actually claimed them. (The grey tiles above stand in for them.)
      </Placeholder>
    </Section>
  );
}

// ------------------------------------------------------- 4. big idea

const BEATS: Array<{ title: string; body: string; icon: IconName }> = [
  { title: 'Heard.', body: 'Every bug and request gets a home, and duplicates get merged into one.', icon: 'messages' },
  { title: 'Ranked.', body: 'Upvotes show you what people want most, in plain numbers.', icon: 'arrow-up' },
  { title: 'Answered.', body: 'Status changes and team replies are public, and everyone who upvoted is notified.', icon: 'check-circle' },
];

function BigIdea({ spot }: { spot: ReturnType<typeof useSpotlight> }) {
  return (
    <Section label="Closing the loop">
      <Heading
        sub="Feedback forms go into a black hole. Forum threads get buried under 400 replies. Publisense turns every request into a public post with a status, a vote count and a team answer, so users can see they were heard and you can see what matters most."
      >
        It&rsquo;s not about collecting feedback. It&rsquo;s about closing the loop.
      </Heading>
      <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
        {BEATS.map((b, i) => (
          <div key={b.title} onPointerMove={spot} className="tm-reveal tm-spot rounded-lg border border-line bg-card p-6" style={{ '--i': i } as CSSProperties}>
            <span className="grid size-8 place-items-center rounded-md bg-brand-soft text-brand">
              <Icon name={b.icon} size={18} />
            </span>
            <h3 className="m-0 mt-4 text-lg font-semibold text-ink">{b.title}</h3>
            <p className="m-0 mt-2 text-base text-ink-secondary">{b.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ------------------------------------------- 5. your board may already exist

function AlreadyExists() {
  const proof = [
    'Posts are attributed and linked to their source.',
    'Claim the board and the Verified team badge appears for everyone.',
    'Nothing posted before you arrived is lost. It becomes your backlog.',
  ];
  return (
    <Section label="Your board may already exist">
      <div className="grid grid-cols-2 items-center gap-9 rounded-lg border border-line bg-subtle p-9 max-md:grid-cols-1 max-md:p-6">
        <div className="tm-reveal flex flex-col gap-4">
          <h2 className="m-0 text-2xl font-bold text-ink">The conversation started without you. Join it.</h2>
          <p className="m-0 text-md text-ink-secondary">
            Publisense boards are open. Users can add any product and start posting before its team arrives. That means your board might already be
            full of real bugs, feature requests and upvotes, waiting for someone from your team to respond.
          </p>
          <div>
            <FindLink variant="primary">
              <Icon name="search" size={16} />
              Search for your product
            </FindLink>
          </div>
        </div>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {proof.map((line, i) => (
            <li key={line} className="tm-reveal flex items-start gap-3 rounded-md border border-line bg-card p-4 text-base text-ink" style={{ '--i': i + 1 } as CSSProperties}>
              <span className="mt-1 text-brand">
                <Icon name="check" size={16} />
              </span>
              {line}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

// ---------------------------------------------------- 6. how it works

const STEPS: Array<{ title: string; body: string; mock: () => ReactNode }> = [
  {
    title: 'Claim your board.',
    body: "Verify with a work email on your product's domain, or a DNS record. Your board gets the Verified team badge.",
    mock: () => <ClaimMock />,
  },
  {
    title: 'Triage what’s waiting.',
    body: 'See open posts sorted by votes, filter bugs from feature requests, and set a status in one click.',
    mock: () => <TriageMock />,
  },
  {
    title: 'Ship and tell everyone.',
    body: 'Mark it Shipped and every upvoter is notified. Your roadmap and changelog update themselves.',
    mock: () => <ShipMock />,
  },
];

function HowItWorks() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    if (typeof window.IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = stepRefs.current.indexOf(e.target as HTMLLIElement);
          if (i >= 0) setActive(i);
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <Section id="how" label="How it works">
      <Heading>Claim, triage, ship. That&rsquo;s it.</Heading>
      <div className="grid grid-cols-2 gap-9 max-md:grid-cols-1">
        <div className="relative flex gap-5">
          <div className="relative w-1 shrink-0 rounded-pill bg-elevated max-md:hidden" aria-hidden="true">
            <div className="tm-progress-fill absolute inset-0 rounded-pill bg-brand" style={{ '--p': (active + 1) / STEPS.length } as CSSProperties} />
          </div>
          <ol className="m-0 flex flex-1 list-none flex-col p-0 max-md:gap-8">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
                aria-current={active === i ? 'step' : undefined}
                className={cx('tm-step tm-steps-spacer flex flex-col justify-center gap-3', active === i && 'is-active')}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={cx(
                      'tm-step-dot grid size-7 shrink-0 place-items-center rounded-pill border font-mono text-sm font-semibold',
                      active === i ? 'border-transparent bg-brand text-on-brand' : 'border-line-strong bg-card text-ink-secondary',
                    )}
                  >
                    {i + 1}
                  </span>
                  <h3 className="m-0 text-xl font-semibold text-ink">{s.title}</h3>
                </span>
                <p className="m-0 text-md text-ink-secondary">{s.body}</p>
                {/* Stacked on mobile: each step carries its own panel. */}
                <div className="hidden max-md:block" aria-hidden="true">
                  {s.mock()}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="max-md:hidden" aria-hidden="true">
          <div className="tm-panel-stack sticky top-10">
            {STEPS.map((s, i) => (
              <div key={s.title} className={cx('tm-xfade', active === i && 'is-on')}>
                {s.mock()}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="tm-reveal m-0 mt-9 text-center text-lg font-semibold text-ink">No widget to install. No forum to moderate. Just answers.</p>
    </Section>
  );
}

// ---------------------------------------------------- 7. feature grid

const FEATURES: Array<{ name: string; body: string; icon: IconName }> = [
  { name: 'Verified team badge', body: "Prove it's really you. Claimed boards show Verified team to every visitor.", icon: 'shield' },
  { name: 'Team voice', body: "Reply as your team, not as a person. Official replies carry your board's name and logo.", icon: 'messages' },
  { name: 'Status timeline', body: 'Under review, Planned, In progress, Shipped, Closed. Every post shows where it stands.', icon: 'status-progress' },
  { name: 'Triage dashboard', body: "What's waiting, what's new this week, total upvotes and what you've shipped, all in one view.", icon: 'gauge' },
  { name: 'Upvotes', body: 'Let demand speak. The most wanted requests rise to the top on their own.', icon: 'arrow-up' },
  { name: 'Duplicate merging', body: 'One request, one thread. Merge duplicates so votes land in one place.', icon: 'status-merged' },
  {
    name: 'Bug or feature request',
    body: "Every post is typed and tagged by platform (iOS, Android, Web, macOS, Windows), so you know what you're looking at.",
    icon: 'tag',
  },
  { name: 'Public roadmap & changelog', body: 'Built from your statuses. No separate doc to keep in sync.', icon: 'layers' },
  { name: 'Upvoter notifications', body: 'Ship it and everyone who asked hears about it by email and in the app.', icon: 'bell' },
  { name: 'Weekly digest', body: 'A Monday roundup of what your users posted and voted on.', icon: 'calendar' },
  { name: 'Direct messages', body: 'Need more detail? Message the person who posted, privately.', icon: 'mail' },
  { name: 'Team roles & invites', body: 'Invite teammates on your domain and manage roles from one place.', icon: 'user-plus' },
  { name: 'Company hubs', body: 'Run several products? Group their boards under one company hub.', icon: 'building' },
  { name: 'Feedback badge', body: 'Put a live "feedback · N open" badge in your README or docs.', icon: 'code' },
];

function FeatureGrid({ spot }: { spot: ReturnType<typeof useSpotlight> }) {
  return (
    <Section id="features" label="Features">
      <Heading sub="Built around how teams triage, not how a forum thinks you should.">Everything a team needs to listen in public</Heading>
      <div className="tm-grid-frame">
        <ul className="relative m-0 grid list-none grid-cols-3 gap-4 p-0 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {FEATURES.map((f, i) => (
            <li key={f.name} onPointerMove={spot} className="tm-reveal tm-spot rounded-lg border border-line bg-card p-5" style={{ '--i': i % 3 } as CSSProperties}>
              <span className="flex items-center gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-md border border-line text-brand">
                  <Icon name={f.icon} size={16} />
                </span>
                <h3 className="m-0 text-md font-semibold text-ink">{f.name}</h3>
              </span>
              <p className="m-0 mt-3 text-base text-ink-secondary">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

// ------------------------------------------------- 8. benefit blocks

const BENEFITS: Array<{ title: string; body: string }> = [
  { title: 'Know what to build next.', body: 'Votes and volume rank every request. Stop guessing from the loudest Slack thread.' },
  {
    title: 'Turn critics into believers.',
    body: 'A public "Shipped" with a team reply does more for trust than any announcement. Users see that asking works.',
  },
  {
    title: 'Stop answering the same question twice.',
    body: 'One public post replaces fifty support tickets. Point people to the thread and let the status speak.',
  },
  { title: 'Ship and be seen shipping.', body: 'Every Shipped post is a mini launch, sent straight to the people who wanted it.' },
  { title: 'Keep your community in one place.', body: 'Not scattered across X replies, Reddit threads, Discord and a forum nobody checks.' },
];

function Benefits() {
  return (
    <Section label="Benefits">
      <div className="flex flex-col border-t border-line">
        {BENEFITS.map((b) => (
          <div key={b.title} className="tm-reveal grid grid-cols-2 gap-6 border-b border-line py-8 max-md:grid-cols-1 max-md:gap-3 max-md:py-6">
            <h3 className="m-0 text-2xl font-bold text-ink">{b.title}</h3>
            <p className="m-0 text-lg text-ink-secondary">{b.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ------------------------------------------- 9. teams of every size (tabs)

const SIZES: Array<{ tab: string; body: string; mock: () => ReactNode }> = [
  { tab: 'Solo makers', body: 'Claim in a minute and reply from your phone. Publisense works as an installable web app.', mock: () => <SoloMock /> },
  { tab: 'Startups', body: 'Share the board with your team, triage weekly, and use the roadmap as your public promise.', mock: () => <StartupMock /> },
  { tab: 'Companies with many products', body: 'Group boards under a company hub, with teams and roles per board.', mock: () => <CompanyMock /> },
];

function SizeTabs() {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const underline = useRef<HTMLSpanElement | null>(null);

  // Sliding underline: position it from the active tab with transform only.
  useEffect(() => {
    const place = () => {
      const tab = tabs.current[active];
      const line = underline.current;
      if (!tab || !line) return;
      line.style.setProperty('--tx', `${tab.offsetLeft}px`);
      line.style.setProperty('--tw', `${tab.offsetWidth}`);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? SIZES.length - 1 : (active + step + SIZES.length) % SIZES.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <Section label="For teams of every size">
      <Heading>From your first user to your thousandth request</Heading>
      <div className="tm-reveal mx-auto flex max-w-content flex-col gap-6">
        <div role="tablist" aria-label="Team size" onKeyDown={onKey} className="relative flex justify-center gap-5 border-b border-line max-sm:gap-3 max-sm:overflow-x-auto">
          {SIZES.map((s, i) => (
            <button
              key={s.tab}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${i}`}
              aria-selected={active === i}
              aria-controls={`${base}-panel-${i}`}
              tabIndex={active === i ? 0 : -1}
              onClick={() => setActive(i)}
              className={cx(
                'border-0 bg-transparent px-1 pb-3 text-base font-semibold whitespace-nowrap transition-colors duration-120',
                active === i ? 'text-ink' : 'text-ink-muted hover:text-ink-secondary',
              )}
            >
              {s.tab}
            </button>
          ))}
          <span ref={underline} className="tm-underline" aria-hidden="true" />
        </div>
        <div className="tm-panel-stack">
          {SIZES.map((s, i) => (
            <div
              key={s.tab}
              role="tabpanel"
              id={`${base}-panel-${i}`}
              aria-labelledby={`${base}-tab-${i}`}
              inert={active !== i}
              aria-hidden={active !== i || undefined}
              className={cx('tm-xfade grid grid-cols-2 items-center gap-7 max-md:grid-cols-1', active === i && 'is-on')}
            >
              <p className="m-0 text-lg text-ink">
                <span className="font-semibold">{s.tab}:</span> <span className="text-ink-secondary">{s.body}</span>
              </p>
              <div aria-hidden="true">{s.mock()}</div>
            </div>
          ))}
        </div>
        <Placeholder>add a &ldquo;Talk to us&rdquo; button for larger teams if/when a team or business plan exists.</Placeholder>
      </div>
    </Section>
  );
}

// ------------------------------------------------------------ 10. proof

function Proof() {
  return (
    <Section label="Proof">
      <Heading>Loved by teams that reply</Heading>
      <div className="tm-reveal mx-auto flex max-w-content flex-col items-center gap-4">
        <Placeholder>
          2–3 quotes from cohort teams after they claim and ship something. Ideal format: one outcome per quote, with a real number only if they give
          one.
        </Placeholder>
        <Placeholder>
          interim option until there are quotes: a &ldquo;See it in action&rdquo; link to a real board where a post has gone all the way to Shipped
          with a team reply (board not chosen yet).
        </Placeholder>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------- 11. trust

function Trust({ spot }: { spot: ReturnType<typeof useSpotlight> }) {
  const items: Array<{ title: string; body: ReactNode; icon: IconName }> = [
    {
      title: 'Verified means verified.',
      body: 'Only people with a work email on your domain, or control of your DNS, can claim your board.',
      icon: 'shield',
    },
    {
      title: 'Your team, your rules.',
      body: 'Official replies stay editable only by current team members. Team access ends when someone leaves.',
      icon: 'users',
    },
    {
      title: 'Users stay in control.',
      body: (
        <>
          Every email has a one-click unsubscribe.
          <Placeholder className="mt-3">add &ldquo;export or delete your account anytime&rdquo; once the delete-account function is confirmed live.</Placeholder>
        </>
      ),
      icon: 'user',
    },
    { title: 'Reasonable email.', body: 'Notifications are batched and capped, so nobody gets spammed.', icon: 'mail' },
  ];
  return (
    <Section label="Trust and privacy">
      <Heading>Open by design. Safe by default.</Heading>
      <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
        {items.map((it, i) => (
          <div key={it.title} onPointerMove={spot} className="tm-reveal tm-spot rounded-lg border border-line bg-card p-6" style={{ '--i': i % 2 } as CSSProperties}>
            <span className="flex items-center gap-3">
              <Icon name={it.icon} size={18} className="text-brand" />
              <h3 className="m-0 text-md font-semibold text-ink">{it.title}</h3>
            </span>
            <div className="mt-2 text-base text-ink-secondary">{it.body}</div>
          </div>
        ))}
      </div>
      <Placeholder className="tm-reveal mt-4">add a link to the Privacy Policy and a security page if one is written.</Placeholder>
    </Section>
  );
}

// ------------------------------------------------------------ 12. FAQ

const FAQS: Array<{ q: string; a: ReactNode }> = [
  {
    q: 'Someone already created a board for our product. Is that allowed?',
    a: 'Yes. Boards are open so users can give feedback anywhere. Claim it and you get the Verified team badge, team voice and the dashboard.',
  },
  {
    q: "What if we don't work on the product's domain?",
    a: 'You can verify with a DNS record instead. If someone else claimed your board by mistake, you can report the wrong owner or ask to join their team.',
  },
  {
    q: 'Do we have to install anything?',
    a: "No. There's no SDK and no widget. Share the board link, or add the feedback badge to your README.",
  },
  { q: 'Can we hide or reject posts?', a: <Placeholder>confirm exact moderation tools available to board teams before publishing.</Placeholder> },
  { q: 'How much does it cost?', a: <Placeholder>pricing / business model not decided yet.</Placeholder> },
];

function FaqItem({ q, a }: { q: string; a: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="tm-faq border-b border-line" data-open={open}>
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-a`}
          id={`${id}-q`}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center gap-4 border-0 bg-transparent py-5 text-left text-md font-semibold text-ink hover:text-brand"
        >
          <span className="flex-1">{q}</span>
          <span className="tm-chevron text-ink-muted">
            <Icon name="chevron-down" size={18} />
          </span>
        </button>
      </h3>
      <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} hidden={!open}>
        {open ? <div className="tm-faq-body pb-5 text-base text-ink-secondary">{a}</div> : null}
      </div>
    </li>
  );
}

function Faq() {
  return (
    <Section id="faq" label="FAQ">
      <Heading>FAQ</Heading>
      <ul className="tm-reveal m-0 mx-auto flex max-w-content list-none flex-col border-t border-line p-0">
        {FAQS.map((f) => (
          <FaqItem key={f.q} q={f.q} a={f.a} />
        ))}
      </ul>
    </Section>
  );
}

// ------------------------------------------------------- 13. final CTA

function FinalCta() {
  const ref = usePauseOffscreen<HTMLElement>();
  return (
    <section ref={ref} data-theme="dark" aria-labelledby="teams-cta-title" className="tm-cta bg-page text-ink">
      <div className="tm-glow" aria-hidden="true" />
      <div className="tm-grain" aria-hidden="true" />
      <div className="tm-reveal mx-auto flex w-full max-w-landing flex-col items-center gap-5 px-7 py-10 text-center max-sm:px-4">
        <div className="h-10" aria-hidden="true" />
        <h2 id="teams-cta-title" className="m-0 max-w-hero text-hero font-bold text-ink">
          Your users are waiting. Answer them.
        </h2>
        <p className="m-0 max-w-hero-lede text-hero-lede text-ink-secondary">Find your product, claim its board, and send your first official reply today.</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ClaimButton />
          <FindLink />
        </div>
        <div className="h-10" aria-hidden="true" />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ page

export default function TeamsPage() {
  usePageTitle('Publisense for teams');
  const root = useReveal<HTMLDivElement>();
  const spot = useSpotlight();
  const reduced = useReducedMotion();
  return (
    <div ref={root} data-reduced-motion={reduced || undefined} className="flex min-h-dvh flex-col bg-page text-ink">
      <AnnouncementBar />
      <TeamsNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero />
        <LogoWall />
        <BigIdea spot={spot} />
        <AlreadyExists />
        <HowItWorks />
        <FeatureGrid spot={spot} />
        <Benefits />
        <SizeTabs />
        <Proof />
        <Trust spot={spot} />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
