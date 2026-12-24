'use client';
import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronRight, FileText, Radio, Compass, Pause, Play } from 'lucide-react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CompanyContextPreview } from './ProductDemo';
import { DecisionSandbox } from './DecisionSandbox';
import { useMarketingMotion } from './HeadlineReveal';
if (typeof window !== 'undefined') gsap.registerPlugin(useGSAP, ScrollTrigger);

export const SIGNUP_HREF = '/signup';
export const BOOK_HREF = '/book';
export const RETAINER_PRICE = '$1,000';

const storyLines = ['Six months later,', 'no one remembers why.'];

const examples = [
  { label: 'Signal', kicker: 'What changed', title: 'A competitor introduces usage-based pricing.', body: 'A new pricing model is a signal. It isn’t evidence that your customers want the same thing.', note: 'Go back to the source', detail: 'Check the allowance, overage charges and which customers the announcement applies to.' },
  { label: 'Impact', kicker: 'What it means for you', title: 'Your pricing decision has a new question.', body: 'Compare customer expectations with your own usage costs before changing your plans.', note: 'An assumption worth challenging', detail: 'Are high-usage accounts less profitable—or are they also your most valuable customers?' },
  { label: 'Decision', kicker: 'What deserves action', title: 'Test the trade-off before changing every plan.', body: 'Compare a usage allowance with a flat price increase. Save your reasoning and what you still need to learn.', note: 'A practical next step', detail: 'Review your highest-usage accounts and speak with customers before choosing a pricing model.' },
] as const;

export function DecisionExample() {
  const [active, setActive] = useState(1);
  const id = useId();
  const item = examples[active];
  return <div className="vs-example" aria-label="Illustrative signal to decision walkthrough">
    <div className="vs-example-top"><span><Compass size={16} aria-hidden="true" /> Your next decision</span><span className="vs-example-label">Illustrative example</span></div>
    <div className="vs-example-context"><span className="vs-kicker">Your company context</span><strong>AI-enabled SaaS · Reviewing pricing</strong></div>
    <div className="vs-example-tabs" aria-label="Example stages">{examples.map((example, i) => <button key={example.label} aria-pressed={active === i} aria-controls={id} onClick={() => setActive(i)}><span>0{i + 1}</span>{example.label}<ChevronRight size={13} aria-hidden="true" /></button>)}</div>
    <div id={id} className="vs-example-content" aria-live="polite" aria-atomic="true"><span className="vs-kicker">{item.kicker}</span><h3>{item.title}</h3><p>{item.body}</p><div className="vs-evidence"><span><FileText size={14} aria-hidden="true" />{item.note}</span><p>{item.detail}</p></div></div>
    <div className="vs-example-bottom"><span>Source → context → reasoning</span><span>You make the call.</span></div>
  </div>;
}

function SignalScene() {
  return <div className="vs-signal-scene" aria-label="Illustrative market, competitor and regulatory signal cards">
    <span className="vs-scene-label"><Radio size={12} aria-hidden="true" /> Your signal feed</span>
    <div className="vs-source-card vs-source-back" data-source-card><span className="vs-category">Market</span><h4>Buying patterns are shifting.</h4><p>Touches your growth target.</p><span className="vs-source-link"><FileText size={12} />Original source <ArrowUpRight size={12} /></span></div>
    <div className="vs-source-card vs-source-middle" data-source-card><span className="vs-category">Regulatory</span><h4>A new duty applies from April.</h4><p>Touches your EU contracts and margin.</p><span className="vs-source-link"><FileText size={12} />Original source <ArrowUpRight size={12} /></span></div>
    <div className="vs-source-card vs-source-front" data-source-card><span className="vs-category"><Radio size={11} />Competitors</span><h4>A rival changes how it charges.</h4><p>Touches your pricing decision.</p><span className="vs-source-link"><FileText size={12} />Original source <ArrowUpRight size={12} /></span></div>
    <span className="vs-art-disclaimer">Illustrative signals · Read against your business</span>
  </div>;
}

const questions = [
  ['Who is VANTAGE for?', 'Founders and operating CEOs of founder-led companies, roughly 10–100 people, who make consequential decisions without a dedicated strategy team or chief of staff. Fit depends more on the decisions you face than on your industry. Signal coverage is deepest for software today and expanding into manufacturing and trade.'],
  ['What does VANTAGE actually do?', 'It starts from your business: what you sell, who buys, your goals, risks, limits, competitors and past decisions. It brings in market, competitor, cost and regulatory changes and connects them to that context. Advisor helps you work through a choice with all of it attached, and every decision is saved with its options, reasoning and what happened next.'],
  ['How is this different from asking ChatGPT or Claude?', 'General AI starts with a blank page and answers what you ask. VANTAGE starts with your company’s live context, brings in the outside changes that touch it, and keeps every decision with its reasoning, so you don’t rebuild the context in every conversation.'],
  ['How should I use the AI analysis?', 'Start with the original sources. Challenge assumptions and verify consequential claims. The analysis helps you work through a choice; you make the call.'],
  ['What does it cost?', 'You start with one month for $1,000. If VANTAGE doesn’t surface a critical blind spot in your first recorded strategic decision, we refund 100% after a 15-minute offboarding review. If it works, continue at $1,000 a month, or pay $9,600 for a year upfront and save 20%.'],
  ['How fresh are the signals?', 'Your external signals refresh automatically every day, and you can refresh them yourself whenever you want.'],
  ['Do I have to share sensitive numbers on day one?', 'No. Start with what your business does, who buys and the decision you’re facing. Add revenue, margins or costs later, when a decision needs them. You can ask for your data to be deleted at any time.'],
] as const;

export function Landing() {
  const root = useRef<HTMLElement>(null);
  const { motionEnabled, setMotionEnabled } = useMarketingMotion();
  useGSAP(() => {
    if (!motionEnabled) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-hero-copy]', { opacity: 0, y: 14, duration: .8, ease: 'power3.out' });
      gsap.from('[data-hero-layer]', { opacity: 0, y: 30, stagger: .12, duration: 1.1, ease: 'power3.out', delay: .15 });
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(el => gsap.from(el, { y: 24, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
      const letters = gsap.utils.toArray<HTMLElement>('[data-story-char]');
      // Custom-property colors keep day/night changes live during the reveal.
      gsap.set(letters, { '--vs-story-enter': '0%', '--vs-story-settle': '0%' });
      gsap.timeline({ scrollTrigger: { trigger: '.vs-story-statement', start: 'top 82%', end: 'bottom 40%', scrub: .4 } })
        .to(letters, { '--vs-story-enter': '100%', duration: .16, stagger: .018, ease: 'none' }, 0)
        .to(letters, { '--vs-story-settle': '100%', duration: .2, stagger: .018, ease: 'none' }, .18);
      gsap.from('[data-source-card]', { x: i => (i - 1) * 35, y: i => 28 + i * 18, rotation: i => (i - 1) * 5, stagger: .08, scrollTrigger: { trigger: '.vs-signal-scene', start: 'top 90%', end: 'center 55%', scrub: 1 } });
    });
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 861px)', () => {
      // Tall stage, sticky frame (no pinning, so the page never locks). Scrolling opens the
      // sandbox to fill the screen, holds while you use it, then closes back to card size.
      const stage = root.current?.querySelector<HTMLElement>('.vs-hero-stage');
      const frame = root.current?.querySelector<HTMLElement>('[data-hero-frame]');
      if (!stage || !frame) return;
      const fill = () => {
        const w = frame.offsetWidth, h = frame.offsetHeight;
        return Math.min(window.innerWidth / w, (window.innerHeight - 16) / h);
      };
      const HOLD_FROM = .36, HOLD_TO = .74;
      const tl = gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: {
        trigger: stage, start: 'top 60%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
        onUpdate: self => { frame.dataset.hold = self.progress > HOLD_FROM && self.progress < HOLD_TO ? '1' : ''; },
      } })
        .to(frame, { scale: fill, borderRadius: 0, duration: .4 })
        .to(frame, { duration: .3 })
        .to(frame, { scale: 1, borderRadius: 20, duration: .3 });

      // While the sandbox fills the screen, the wheel scrolls inside it first; at its top or
      // bottom the page takes over again (stopPropagation keeps Lenis from also moving the page).
      const onWheel = (e: WheelEvent) => {
        if (frame.dataset.hold !== '1') return;
        const screen = frame.querySelector<HTMLElement>('.vx-screen');
        if (!screen || screen.scrollHeight <= screen.clientHeight + 1) return;
        const dy = e.deltaY;
        const can = dy > 0 ? screen.scrollTop + screen.clientHeight < screen.scrollHeight - 1 : screen.scrollTop > 0;
        if (!can) return;
        e.preventDefault(); e.stopPropagation();
        screen.scrollTop += dy;
      };
      frame.addEventListener('wheel', onWheel, { passive: false });

      // "Explore the live sandbox" lands where the sandbox is open full-screen.
      const onLink = (e: MouseEvent) => {
        const a = (e.target as HTMLElement).closest?.('a[href="#sandbox"]');
        if (!a) return;
        e.preventDefault();
        const st = tl.scrollTrigger;
        if (!st) return;
        const y = st.start + (st.end - st.start) * ((HOLD_FROM + HOLD_TO) / 2 - .04);
        window.scrollTo({ top: y, behavior: 'smooth' });
      };
      document.addEventListener('click', onLink);
      return () => { frame.removeEventListener('wheel', onWheel); document.removeEventListener('click', onLink); delete frame.dataset.hold; };
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [motionEnabled], revertOnUpdate: true });
  return <main id="main" ref={root}>
    <section className="vs-hero-field vs-texture-field" data-motion={motionEnabled ? 'on' : 'off'}>
      <div className="vs-hero2 vs-container" data-hero-copy><span className="vs-kicker"><i className="vs-dot" />The strategic context engine for operating CEOs</span><div className="vs-hero2-row"><div className="vs-hero2-main"><h1>Your company records every invoice.<br /><span>It records none of its decisions.</span></h1><p className="vs-hero-hook">VANTAGE grounds every strategic call in your actual margins, limits and past calls, <strong>before you commit.</strong></p></div><div className="vs-hero2-side"><p>The context lives in your head. Market shifts live in your inbox. Decisions happen in a Slack thread, and six months later no one remembers why.</p><div className="vs-actions"><Link className="vs-button" href={BOOK_HREF}>Stress-test a real decision <ArrowUpRight size={16} aria-hidden="true" /></Link><a className="vs-text-link" href="#sandbox">Explore the live sandbox (no login) <ArrowRight size={16} aria-hidden="true" /></a></div><p className="vs-hero-note">General AI starts with a blank page. VANTAGE starts with your company’s live context.</p></div></div></div>
      <div className="vs-hero-stage"><div className="vs-hero-sticky"><div className="vs-hero-frame" data-hero-frame><DecisionSandbox /></div></div></div>
      <div className="vs-hero-base vs-container"><span>For founders and operating CEOs.<br /><strong>Built around the decisions you carry.</strong></span><div className="vs-hero-topics"><span>Your context</span><span>Outside change</span><span>The decision</span><span>The record</span></div><button className="vs-motion-control" aria-pressed={!motionEnabled} onClick={() => setMotionEnabled(v => !v)}>{motionEnabled ? <Pause size={12} /> : <Play size={12} />}{motionEnabled ? 'Pause motion' : 'Play motion'}</button></div>
    </section>


    <section className="vs-story"><div className="vs-story-inner vs-container"><span className="vs-kicker">A headline isn’t a decision.</span><h2 className="vs-story-statement" aria-label={storyLines.join(' ')}>{storyLines.map((line, lineIndex) => <span className="vs-story-line" aria-hidden="true" key={line}>{line.split(' ').map((word, wordIndex) => <span key={wordIndex}><span className="vs-story-word">{Array.from(word).map((char, charIndex) => <span data-story-char key={charIndex}>{char}</span>)}</span>{' '}</span>)}{lineIndex === 0 && <br />}</span>)}</h2><div className="vs-story-bottom"><p>The context lives in your head. The market news lives in your inbox.<br />The decision gets made in a chat window, and six months later no one remembers why.</p><span>Your business <ArrowRight size={14} />What changed <ArrowRight size={14} />The decision</span></div></div></section>

    <div id="how-it-works" className="vs-how">
      <section className="vs-feature-band vs-texture-field"><div className="vs-feature-row vs-container"><div className="vs-feature-copy" data-reveal><span className="vs-kicker"><span className="vs-step">01</span>Start from your business</span><h2>It knows your business<br />before it advises.</h2><p>What you sell, who buys, your goals, top risks, the limits you work within, your competitors and every decision you’ve made. Advisor keeps this context current as you work, so every answer starts from your company, not a blank page.</p><Link href="/product" className="vs-text-link">How business context works <ArrowRight size={16} /></Link></div><div className="vs-impact-scene" data-reveal><CompanyContextPreview /></div></div></section>
      <section className="vs-feature-row vs-feature-reverse vs-container"><div className="vs-feature-copy" data-reveal><span className="vs-kicker"><span className="vs-step">02</span>Connect what changed</span><h2>Same headline.<br />Different implications.</h2><p>Market moves, competitor updates, cost shifts and regulatory news, read against your goals, risks and limits. You see which part of your business a change touches, why, and what to check, with the original source one click away.</p><Link href="/product" className="vs-text-link">See how signals connect <ArrowRight size={16} /></Link></div><SignalScene /></section>
      <section className="vs-feature-band vs-texture-field"><div className="vs-feature-row vs-container"><div className="vs-feature-copy" data-reveal><span className="vs-kicker"><span className="vs-step">03</span>Stress-test the call</span><h2>An advisor with<br />no reason to agree with you.</h2><p>Advisor works through the choice with your company context attached. It questions the assumption, names the trade-off and says when the evidence isn’t there. Then record the decision, the reasoning and what you still need to learn.</p><p className="vs-small-copy">Try the example. Move from signal to impact to decision. Or <a href="#sandbox">make a call in the sandbox</a>.</p><Link href="/product" className="vs-text-link">Inside the workspace <ArrowRight size={16} /></Link></div><div className="vs-decision-scene" data-reveal><DecisionExample /></div></div></section>
    </div>

    <section className="vs-section vs-container vs-why"><div data-reveal><span className="vs-kicker">Why VANTAGE</span><h2>One place for your context,<br /><span className="vs-soft-ink">the changes and the call.</span></h2><p>Your company context, the changes around it and every decision you make stay in one place. So the next decision starts where the last one ended.</p></div><div className="vs-workflow">{[
      ['Your business, understood', 'Goals, risks, limits, competitors and past decisions shape every answer and every signal.'],
      ['What changed, connected', 'Outside changes tied to the part of your business they touch, with the source one click away.'],
      ['Decide, then review', 'Options compared and assumptions questioned before you commit. The choice, the reasoning and what happened next, kept together.'],
    ].map(([title, copy], i) => <article key={title} data-reveal><div className="vs-step-top">0{i + 1}</div><h3>{title}</h3><p>{copy}</p></article>)}</div><p className="vs-note">Today you record what happened and review it against what you expected. <strong>In development:</strong> connecting decisions to your business metrics directly, so every decision teaches the next one.</p></section>

    <section className="vs-use-section"><div className="vs-container vs-use-layout"><div data-reveal><span className="vs-kicker">For the person making the call</span><h2>Your desk.<br />Your decisions.<br /><span className="vs-soft-ink">A clearer view.</span></h2><p>Built for founder-led companies, roughly 10–100 people, where one decision can move the year. Software, manufacturing, trade and marketplaces.</p></div><div className="vs-use-rows">{[
      ['01', 'Market expansion', 'Is this the right market to enter next?'],
      ['02', 'Pricing & margins', 'Should our pricing change?'],
      ['03', 'Competitive moves', 'Do we respond—or stay the course?'],
      ['04', 'Business risk', 'What needs my attention now?'],
    ].map(([number, label, question]) => <Link href="/use-cases" key={label}><span className="vs-micro">{number} / {label}</span><span>{question}</span><ArrowUpRight size={19} aria-hidden="true" /></Link>)}</div></div></section>

    <section className="vs-pilot-band vs-texture-field"><div className="vs-container vs-pilot-card" data-reveal><div className="vs-pilot-copy"><span className="vs-kicker">An invitation from the founder</span><h2>Bring a real decision.<br />Let’s make it clearer.</h2><p>I’m Bita, founder of VANTAGE. Book a call and bring a decision you’re facing now. If VANTAGE fits, I’ll set up your workspace with you and stay close while you use it. Tell me honestly what helped and what didn’t.</p><Link href={BOOK_HREF} className="vs-button">Book a 30-minute call <ArrowUpRight size={16} /></Link><span className="vs-pilot-fine">30-day money-back guarantee. <Link href="/pricing">See how it works.</Link></span></div><div className="vs-pilot-schedule"><span className="vs-pilot-number">30<span>days,<br />money-back</span></span><div><p><span>Start</span>Starter month: 30 days for {RETAINER_PRICE}, full refund if it isn’t the right fit</p><p><span>Then</span>{RETAINER_PRICE} a month, or $9,600 a year</p></div><span>One plan. Everything included.<br /><Link href="/pricing">See pricing and what’s included</Link></span></div></div></section>

    <section className="vs-section vs-container vs-faq-layout"><div data-reveal><span className="vs-kicker">A few useful answers</span><h2>Good questions.<br />Straight answers.</h2><Link href="/pricing" className="vs-text-link">See pricing <ArrowUpRight size={16} /></Link></div><div className="vs-faq">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>
    <section className="vs-closing"><div className="vs-container"><span className="vs-kicker">Command the signal. Eliminate the noise.</span><h2>Every decision,<br />seen whole.</h2><div className="vs-actions"><Link href={BOOK_HREF} className="vs-button">Book a 30-minute call <ArrowUpRight size={16} /></Link><Link href="/pricing" className="vs-text-link">See pricing <ArrowRight size={16} /></Link></div></div></section>
  </main>;
}
