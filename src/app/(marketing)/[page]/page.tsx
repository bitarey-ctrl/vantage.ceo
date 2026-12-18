import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Check, Minus } from 'lucide-react';
import { DecisionExample } from '@/components/marketing/Landing';
import { ProductDemo } from '@/components/marketing/ProductDemo';
import { MeetingBooking } from '@/components/marketing/MeetingBooking';

const pages = {
  product: { title: 'How VANTAGE works', description: 'VANTAGE starts from your business context, connects the outside changes that touch it, and helps you make and record the decision.' },
  'use-cases': { title: 'Who VANTAGE is for', description: 'Decision intelligence for founder-led companies. Pricing, competition, trade, expansion and risk decisions, with illustrative examples.' },
  pricing: { title: 'Pricing', description: 'Try VANTAGE free for 14 days, no card required. Then $1,000 a month on the founding plan, locked in for the first 10 companies.' },
  about: { title: 'Our story', description: 'Why VANTAGE exists: help founders and CEOs decide with the full picture and learn honestly from the calls they make.' },
  trust: { title: 'Trust and security', description: 'What VANTAGE stores, who processes it, how to delete it, and how to read an AI analysis before relying on it.' },
  privacy: { title: 'Privacy', description: 'How VANTAGE collects, uses and protects your information, in plain language.' },
  terms: { title: 'Terms of use', description: 'The plain-language terms for using VANTAGE.' },
  book: { title: 'Book a call · 30 minutes', description: 'A 30-minute call with VANTAGE’s founder on Google Meet. Bring one real decision you are weighing.' },
  contact: { title: 'Contact VANTAGE', description: 'Talk to VANTAGE about your company’s next decision, pricing or a product question.' },
} as const;

const plans = [
  { name: 'Free trial', price: '$0', unit: ' / 14 days', forWho: 'Try the full workspace on one real decision.', cta: 'Start free for 14 days', href: '/signup', featured: false, items: ['Full access, no card', 'Company context, signals and Advisor', 'Optional 30-minute setup call', 'Nothing charged automatically'] },
  { name: 'Founding plan', price: '$1,000', unit: ' / month', forWho: 'The workspace, plus one decision worked through with the founder every month.', cta: 'Start with the free trial', href: '/signup', featured: true, items: ['Everything in VANTAGE', 'One guided decision every month: call, written memo, review', 'Decision record and reviews', 'Price locked for the first 10 companies', 'Cancel any time'] },
  { name: 'Decision Review', price: '$750', unit: ' one-time', forWho: 'One big decision, worked through with the founder. No subscription.', cta: 'Book a call to start', href: '/book', featured: false, items: ['Framing call to define the decision', 'Written memo: risks, options, what to check', 'Review call', 'Counts toward your first month if you join within 14 days'] },
] as const;
const compare: readonly (readonly [string, boolean | string, boolean | string, boolean | string])[] = [
  ['Company context, signals and Advisor', true, true, false],
  ['Decision record and reviews', true, true, false],
  ['Guided decision: call, written memo, review', false, 'Every month', 'Once'],
  ['Free written decision breakdown', true, true, true],
  ['Setup call with the founder', 'Optional', true, true],
  ['Direct access to the founder', false, true, false],
  ['Length', '14 days', 'Monthly, cancel any time', 'One decision'],
];
type PageName = keyof typeof pages;
function validPage(name: string): name is PageName { return Object.hasOwn(pages, name); }
export function generateStaticParams() { return Object.keys(pages).map(page => ({ page })); }
export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const { page } = await params;
  if (!validPage(page)) return {};
  return { ...pages[page], alternates: { canonical: '/' + page }, openGraph: { ...pages[page], url: '/' + page } };
}
function Intro({ kicker, title, children }: { kicker: string; title: ReactNode; children: ReactNode }) {
  return <section className="vs-container vs-page-hero"><span className="vs-kicker">{kicker}</span><h1>{title}</h1><p>{children}</p></section>;
}
function NextStep() {
  return <section className="vs-closing vs-container"><span className="vs-kicker">14 days free · No card required</span><h2>Start with the decision<br /><em>you’re facing now.</em></h2><div className="vs-actions"><Link className="vs-button" href="/signup">Start free for 14 days <ArrowUpRight size={17} /></Link><Link className="vs-text-link" href="/book">Book a 30-minute call <ArrowRight size={17} /></Link></div></section>;
}
export default async function PublicPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  if (!validPage(page)) notFound();
  return <main id="main">
    {page === 'product' && <>
      <Intro kicker="The VANTAGE workspace" title={<>From a market change<br />to <em>a considered decision.</em></>}>VANTAGE starts from how your business works, connects the outside changes that touch it, and helps you make the call. Every decision is kept with its reasoning and what happened next.</Intro>
      <section className="vs-feature-band vs-texture-field"><div className="vs-container vs-page-section vs-split"><div><span className="vs-kicker">Try the workspace</span><h2>See the pieces<br /><em>work together.</em></h2><p>Open a check-in, see how a change connects to the company’s goals and limits, work it through as a decision with Advisor and record the choice. This interactive example uses a fictional company and prewritten analysis.</p></div><ProductDemo /></div></section>
      <section className="vs-container vs-page-section vs-split"><div><span className="vs-kicker">01 / Start with your business</span><h2>Your context<br /><em>changes the question.</em></h2><p>Tell VANTAGE what you sell, who buys it, your goal for the quarter, your top risks, the limits you work within, your competitors and how you like to decide. Advisor suggests updates as your business changes, and every past decision adds to the picture. The same market event can matter very differently to two companies.</p><div className="vs-inline-list"><span>Product</span><span>Customers</span><span>Goals</span><span>Risks</span><span>Limits</span><span>Competitors</span><span>Past decisions</span></div></div><DecisionExample /></section>
      <section className="vs-container vs-page-section"><span className="vs-kicker">02 / Work through the change</span><h2>Evidence first.<br /><em>Implications next.</em></h2><div className="vs-workflow">{[
        ['Signals', 'Review changes with source links and categories. Choose a signal worth examining.'],
        ['Impact analysis', 'Explore how it could affect your business. Inspect the source and challenge the interpretation.'],
        ['Strategies & Advisor', 'Compare possible responses. Ask Advisor to work through a choice with your company context attached. Keep assumptions visible.'],
      ].map(([title, copy], i) => <article key={title}><div className="vs-step-top">0{i + 1}</div><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
      <section className="vs-container vs-page-section vs-reading"><span className="vs-kicker">03 / Keep the reasoning</span><h2>Save the call.<br /><em>Come back to the why.</em></h2><p>Record your decision, rationale, confidence, known context and open questions. Use the blind-spot review to question assumptions before you commit. Keep the source of the change alongside the reasoning.</p><p>Return to saved decisions and record strategy outcomes as you learn. A decision history is most useful when your reasoning and results are honest.</p><p><strong>In development:</strong> connecting decisions to measurable business outcomes, so you can review what happened after the call and what it should change next time.</p><p className="vs-note">AI analysis is interpretation. Inspect the source and verify consequential claims before acting.</p><Link href="/trust" className="vs-text-link">Read about sources and AI <ArrowRight size={16} /></Link></section><NextStep />
    </>}
    {page === 'use-cases' && <>
      <Intro kicker="For founders and operating CEOs" title={<>A clearer view of<br /><em>the decisions you carry.</em></>}>You’re responsible for the call. You need to understand what changed, where it affects your business and what to investigate before moving.</Intro>
      <section className="vs-container vs-page-section vs-reading"><span className="vs-kicker">Who it fits</span><h2>Founder-led companies.<br /><em>Consequential choices.</em></h2><p>Built for founders and operating CEOs of companies of roughly 10–100 people: software businesses, manufacturers, exporters and marketplaces. What matters most is the decision you face, not the industry label.</p><p>Signal coverage is deepest for software today and expanding into manufacturing and trade. Tell us your decision and the sources you rely on, and we’ll tell you honestly whether VANTAGE fits.</p></section>
      {[
        ['Trade & tariffs', 'Does a tariff shift change your sourcing plan?', 'A tariff change raises the landed cost of a key input, or of your exports to one market.', 'Check the actual scope and timing, size the exposure across products and buyers, and compare absorbing, repricing or shifting supply before you commit.'],
        ['Product priorities', 'Should this move change your roadmap?', 'A competitor launches a capability your customers have also asked about.', 'Explore how the change relates to your product and customers. Compare a focused validation step with a larger build. Record which assumptions need evidence.'],
        ['Pricing & margins', 'What should change before your margin does?', 'A competitor introduces a new pricing model, or a marketplace rival cuts its take rate.', 'Bring the signal into your pricing decision. Check actual terms and your own costs, then compare options before changing every customer’s plan.'],
        ['Competitive moves', 'Does their move change your next one?', 'A rival enters your market, changes its pricing or announces a new capability.', 'Look beyond the announcement. Compare the change with your customers and priorities, explore possible consequences, and decide what deserves a response.'],
        ['Business risk', 'Which change deserves a closer look?', 'A relevant policy, market or supplier change raises a question about your current plan.', 'Examine the source and possible exposure. Capture what is known, what requires specialist advice and when the decision needs review.'],
      ].map(([label, title, change, action]) => <section className="vs-container vs-page-section vs-split" key={label}><div><span className="vs-kicker">{label}</span><h2>{title}</h2></div><div><span className="vs-kicker">An illustrative situation</span><p>{change}</p><p>{action}</p></div></section>)}<NextStep />
    </>}
    {page === 'pricing' && <>
      <section className="vs-container vs-pricing-hero"><span className="vs-pill">Pricing</span><h1>Try it free.<br /><em>Pay when it earns its place.</em></h1><p>Use VANTAGE on a real decision for 14 days, with no card. Keep going if it helps you decide better. Walk away if it doesn’t.</p></section>
      <section className="vs-container vs-pricing-grid">{plans.map(plan => <article key={plan.name} className={'vs-pcard' + (plan.featured ? ' vs-pcard-featured' : '')}>
        <div className="vs-pcard-head"><span className="vs-pill">{plan.name}</span>{plan.featured && <span className="vs-pcard-flag">Founding price</span>}<p className="vs-pcard-price">{plan.price}<span>{plan.unit}</span></p></div>
        <p className="vs-pcard-for">{plan.forWho}</p>
        <Link className={'vs-pcard-cta' + (plan.featured ? ' vs-pcard-cta-red' : '')} href={plan.href}>{plan.cta} <ArrowUpRight size={15} aria-hidden="true" /></Link>
        <ul className="vs-pcard-list">{plan.items.map(item => <li key={item}><Check size={14} aria-hidden="true" />{item}</li>)}</ul>
        <p className="vs-pcard-bonus"><strong>Bonus</strong> A free written breakdown of your decision</p>
      </article>)}</section>
      <p className="vs-container vs-pricing-fine">Online card payment isn’t switched on yet, so nothing is charged without you agreeing first.</p>
      <section className="vs-container vs-compare"><div className="vs-compare-intro"><span className="vs-pill">Compare</span><h2>What each package includes.</h2></div>
        <div className="vs-compare-table" role="table" aria-label="Compare packages">
          <div className="vs-compare-row vs-compare-headrow" role="row"><span role="columnheader">What you get</span>{plans.map(plan => <span role="columnheader" key={plan.name}><small>{plan.name}</small><strong>{plan.price}<em>{plan.unit}</em></strong></span>)}</div>
          {compare.map(([label, ...cells]) => <div className="vs-compare-row" role="row" key={label}><span role="rowheader">{label}</span>{cells.map((cell, i) => <span role="cell" key={i}>{cell === true ? <Check size={16} aria-label="Included" /> : cell === false ? <Minus size={16} aria-label="Not included" /> : cell}</span>)}</div>)}
        </div></section>
      <section className="vs-section vs-container vs-faq-layout"><div><span className="vs-pill">Questions</span><h2>Straight answers.</h2><Link href="/book" className="vs-text-link">Book a 30-minute call <ArrowUpRight size={16} /></Link></div><div className="vs-faq">{[
        ['Do I need a card for the trial?', 'No. Sign up with your email or Google account and start. Nothing is charged automatically.'],
        ['What happens when the trial ends?', 'You decide. If VANTAGE is useful, continue on the founding plan. If not, your access ends and you can ask us to delete your data.'],
        ['What’s the difference between the Decision Review and the founding plan?', 'The Decision Review is one decision, done with the founder, for $750. The founding plan includes one of those every month, plus the full workspace, for $1,000. If you start with a Review and join within 14 days, the $750 counts toward your first month.'],
        ['Is the price per person?', 'No. It is per company. The founding plan is built for the person making the call, usually the founder or CEO.'],
        ['What do I need to share?', 'Start with what your business does, who buys and the decision you’re facing. Add financial detail later, only when a decision needs it.'],
        ['Can I cancel?', 'Yes, any time. There is no long-term contract.'],
      ].map(([q, a]) => <details key={q}><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div></section>
      <section className="vs-pricing-band"><div className="vs-container"><h2>Not sure which one fits?<br /><em>Get a free breakdown of your decision.</em></h2><div className="vs-actions"><a className="vs-button vs-button-light" href="mailto:bita@vantage.ceo?subject=Free%20decision%20breakdown&body=Company%20and%20website%3A%20%0AYour%20role%3A%20%0AThe%20decision%20you%E2%80%99re%20facing%3A%20%0AWhen%20you%20need%20to%20decide%3A%20">Request a free breakdown <ArrowUpRight size={16} /></a><Link className="vs-text-link" href="/book">Or book a 30-minute call <ArrowRight size={16} /></Link></div></div></section>
    </>}
    {page === 'about' && <>
      <Intro kicker="Our story" title={<>How does a CEO know<br /><em>the decision was right?</em></>}>VANTAGE started with that question. Before the fact, no one can know for certain. But you can decide with the full picture, and learn honestly after. We built VANTAGE for both.</Intro>
      <section className="vs-container vs-page-section vs-reading"><h2>Why we’re building VANTAGE.</h2><p>Founders and CEOs have more information than ever, but a headline, dashboard or long report can still leave the most important question unanswered: what should change in the business?</p><p>We’re building VANTAGE to close that gap. Connect the external signal to the company’s context. Make the possible consequences visible. Help you weigh a decision and keep the reasoning behind it.</p><p>The ambition is a dependable intelligence workspace for the person carrying the decision. The work now is to make that useful around real choices, with founders and CEOs who will tell us honestly where it falls short.</p><p className="vs-signature">Bita</p><span className="vs-kicker">Founder, VANTAGE</span></section>
      <section id="mission" className="vs-feature-band vs-texture-field"><div className="vs-container vs-page-section vs-principles"><article><span className="vs-kicker">Our mission</span><h2>Make the change<br /><em>useful to the decision.</em></h2><p>Help CEOs connect credible market signals to their business, understand the possible consequences, and make a considered next move.</p></article><article><span className="vs-kicker">Our vision</span><h2>A clearer view<br /><em>for every builder.</em></h2><p>A future where access to useful strategic intelligence doesn’t depend on having a large research team. Where every decision carries its evidence and reasoning, connects to what happened next, and teaches the one after it.</p></article></div></section>
      <section className="vs-container vs-page-section"><span className="vs-kicker">What guides the work</span><h2>Clarity has to be earned.</h2><div className="vs-workflow">{[
        ['Evidence stays visible', 'Keep the original source close. Make the distinction between a reported fact and an AI interpretation clear.'],
        ['Your context matters', 'Understand the business behind the question. The same signal can lead to different choices.'],
        ['You make the call', 'Surface possibilities and challenge assumptions. The decision and judgement remain yours.'],
      ].map(([title, copy], i) => <article key={title}><div className="vs-step-top">0{i + 1}</div><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
      <section className="vs-container vs-page-section vs-reading"><h2>Clarity is a practice.</h2><p>A useful analysis should help you ask a better question, inspect the evidence and make a considered call. That is the standard we want VANTAGE to earn—one decision at a time.</p><Link href="/signup" className="vs-text-link">Try it free for 14 days <ArrowRight size={16} /></Link></section><NextStep />
    </>}
    {page === 'trust' && <>
      <Intro kicker="Trust and security" title={<>Your business stays yours.<br /><em>Your judgement stays in charge.</em></>}>What VANTAGE stores, who processes it, how to remove it, and how to read an AI analysis before you rely on it.</Intro>
      <section className="vs-container vs-page-section"><span className="vs-kicker">Your data at a glance</span><div className="vs-workflow">{[
        ['Share only what a decision needs', 'Start with what you sell, who buys and the decision in front of you. Add financial detail later, when a decision calls for it. Keep passwords and private customer records out.'],
        ['Never sold, never used to train AI', 'We don’t sell your information. VANTAGE uses Anthropic’s commercial API, which does not train its models on your inputs.'],
        ['Delete it when you want', 'Email bita@vantage.ceo and we delete your account and company data. You can also ask for a copy of what we hold.'],
      ].map(([title, copy], i) => <article key={title}><div className="vs-step-top">0{i + 1}</div><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
      {[
        ['Who processes your data', 'A short list of trusted providers.', 'VANTAGE runs on Vercel (hosting) and Supabase (database and sign-in). AI analysis is processed by Anthropic. Account emails are sent through Resend. If you sign in with Google, Google confirms who you are. Each provider only receives what it needs to do its job.'],
        ['How it’s protected', 'Sensible basics, stated plainly.', 'Traffic to VANTAGE is encrypted (HTTPS). Data is stored with our database provider, encrypted at rest. Each account can only see its own company data. We are a young company and do not hold a formal certification such as SOC 2 yet. If your company needs a security review, contact us before sharing confidential information.'],
        ['Original sources', 'Go back to what actually changed.', 'Signals come from news providers and publisher feeds. Open the original source, check when it was published and confirm that it supports the claim. A source link helps you inspect an analysis; it doesn’t guarantee the source is right.'],
        ['AI interpretation', 'Examine the reasoning.', 'VANTAGE uses AI to relate information to your company context and explore possible consequences. AI can misread a source, miss context or make an unsupported claim. Treat recommendations and blind spots as questions to check. You make the call.'],
      ].map(([label, title, body]) => <section className="vs-container vs-page-section vs-reading" key={label}><span className="vs-kicker">{label}</span><h2>{title}</h2><p>{body}</p></section>)}
      <section className="vs-container vs-page-section vs-reading"><p>Read the full <Link href="/privacy">privacy notice</Link> and <Link href="/terms">terms of use</Link>.</p></section>
      <section className="vs-closing vs-container"><h2>A question about<br /><em>your data?</em></h2><div className="vs-actions"><Link href="/contact" className="vs-button">Contact us <ArrowUpRight size={17} /></Link><Link href="/book" className="vs-text-link">Book a 30-minute call <ArrowRight size={17} /></Link></div></section>
    </>}
    {page === 'privacy' && <>
      <Intro kicker="Privacy notice · Last updated 18 December 2026" title={<>Your information,<br /><em>in plain language.</em></>}>This notice explains what VANTAGE collects, why, and the choices you have. Questions go to bita@vantage.ceo.</Intro>
      {[
        ['What we collect', 'Your account details (name, email and how you sign in). The company context you add, such as what you sell, your customers, goals, risks, competitors and decisions. What you write to Advisor. Basic usage events, such as which pages you open, so we can improve the product. If you book a call, the details you give the booking form.'],
        ['Why we use it', 'To run your workspace, connect outside changes to your business, answer your questions in Advisor, keep your decision record, send account emails and improve VANTAGE. We don’t sell your information or use it for advertising.'],
        ['Who processes it', 'Vercel hosts the site. Supabase stores your data and handles sign-in. Anthropic processes AI requests and does not train its models on them. Resend sends account emails. Google handles Google sign-in and call bookings. News providers receive search terms, such as industry or competitor names, to find relevant signals.'],
        ['How long we keep it', 'While your account is active. When you ask us to delete your account, we delete your account and company data, except anything we must keep by law.'],
        ['Your choices', 'You can update your company context at any time, ask for a copy of your data, or ask us to delete it. Email bita@vantage.ceo and we’ll respond within 30 days.'],
        ['Changes', 'If this notice changes in a meaningful way, we’ll update the date above and tell active users by email.'],
      ].map(([title, body]) => <section className="vs-container vs-page-section vs-reading" key={title}><h2>{title}</h2><p>{body}</p></section>)}
    </>}
    {page === 'terms' && <>
      <Intro kicker="Terms of use · Last updated 18 December 2026" title={<>The rules,<br /><em>kept short.</em></>}>By creating an account or using VANTAGE, you agree to these terms. Questions go to bita@vantage.ceo.</Intro>
      {[
        ['The service', 'VANTAGE is a decision-support workspace. It connects outside changes to your business context and helps you think through choices. It is not legal, financial, tax or investment advice. Decisions, and their consequences, remain yours.'],
        ['Trial and pricing', 'New accounts get a 14-day free trial with no card required. After the trial, continued use is on the plan and price shown on the pricing page. Nothing is charged without your agreement, and you can cancel any time.'],
        ['Your account', 'Keep your login details private and give accurate information. You are responsible for what happens under your account. Don’t upload content you don’t have the right to share.'],
        ['Fair use', 'Don’t misuse the service: no attempts to break security, overload the system, scrape it or resell it.'],
        ['Your content', 'Your company context and decisions belong to you. You give us permission to process them only to run VANTAGE for you, as described in the privacy notice.'],
        ['AI output', 'AI analysis can be wrong or incomplete. Check original sources and verify important claims before acting on them.'],
        ['Availability and liability', 'We work to keep VANTAGE available and accurate but can’t promise it will always be error-free. To the extent the law allows, our liability is limited to the amount you paid us in the 12 months before a claim.'],
        ['Ending use', 'You can stop at any time and ask us to delete your data. We may suspend accounts that break these terms.'],
      ].map(([title, body]) => <section className="vs-container vs-page-section vs-reading" key={title}><h2>{title}</h2><p>{body}</p></section>)}
    </>}
    {page === 'book' && <MeetingBooking bookingUrl={process.env.NEXT_PUBLIC_VANTAGE_BOOKING_URL || 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ2ofkTSyqOlugiB54pmbn74qfP1AVI6qbn2kMtEimJDM7e6lnhWIBI1nYKebqWdFtZjDJAI7GQH?gv=true'} />}
    {page === 'contact' && <>
      <Intro kicker="Direct access to the founder" title={<>Let’s talk about<br /><em>your next decision.</em></>}>Tell me what you’re building, what changed and which decision you’re weighing. I’ll help you see whether VANTAGE fits.</Intro>
      <section className="vs-container vs-page-section vs-split"><div><span className="vs-kicker">Bita · Founder, VANTAGE</span><h2>A real conversation.<br /><em>Start here.</em></h2><Link href="/book" className="vs-button">Book a 30-minute conversation <ArrowUpRight size={17} /></Link><a href="mailto:bita@vantage.ceo?subject=VANTAGE%20conversation" className="vs-text-link">bita@vantage.ceo <ArrowUpRight size={17} /></a></div><div><h3>A useful first message</h3><p>Your company and role. One decision you’re facing. The market or competitor change behind it. That’s enough to start.</p><p>For an existing account, include the page where you’re stuck and what you expected to happen. Please keep passwords and private customer data out of your message.</p><Link href="/pricing" className="vs-text-link">See pricing and the free trial <ArrowRight size={16} /></Link></div></section>
    </>}
  </main>;
}
