'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, ArrowUpRight, Check, FileText, RotateCcw, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/vantage/brand-logo';

// Public sandbox in the look of the signed-in app. Fictional companies and fixed arithmetic only:
// no login, no API calls, no AI output. The visitor picks an industry, sees one outside change read
// against the company's own rule, makes the call and triggers the rule check themselves.

type Option = { label: string; detail: string; result: string; breach: boolean; headline: string; body: string; tradeOff: string; reversible: string; check: string };
type Scenario = { key: string; industry: string; company: string; initial: string; category: string; signal: string; summary: string; rule: string; today: string; question: string; options: [Option, Option] };

const scenarios: Scenario[] = [
  {
    key: 'software', industry: 'Software', company: 'Northline Analytics', initial: 'N', category: 'Cost base',
    signal: 'Your cloud provider raises compute prices 18% from May 1.',
    summary: 'Hosting is about 20% of revenue for Northline today.',
    rule: 'Gross margin never below 70%', today: '73% today',
    question: 'Absorb the increase, or move heavy users to usage pricing?',
    options: [
      { label: 'Absorb it', detail: 'Keep every plan as it is.', result: '69.4%', breach: true,
        headline: 'Rule check: this breaks your 70% margin floor.',
        body: 'An 18% rise on hosting worth 20% of revenue takes gross margin from 73% to about 69.4%.',
        tradeOff: 'No customer sees a change. Margin pays for it.', reversible: 'Hard to undo. The margin is spent every month it runs.', check: 'Can you cut hosting cost before May instead?' },
      { label: 'Usage pricing for heavy users', detail: 'Your 12 largest accounts pay for what they use.', result: '72.1%', breach: false,
        headline: 'Holds your floor, with accounts to watch.',
        body: 'Passing most of the increase to the heaviest users keeps gross margin at about 72.1%.',
        tradeOff: 'Protects margin. Your largest accounts may push back at renewal.', reversible: 'Partly. Pricing changes are hard to walk back with the same customers.', check: 'How many of the 12 renew in the next six months?' },
    ],
  },
  {
    key: 'manufacturing', industry: 'Manufacturing & trade', company: 'Halden Components', initial: 'H', category: 'Tariffs',
    signal: 'The EU adds a 9% duty on imported steel fasteners from April 1.',
    summary: 'Two of Halden’s three distributor contracts allow a surcharge.',
    rule: 'Gross margin never below 18%', today: '24% today',
    question: 'Absorb the duty, or add a surcharge?',
    options: [
      { label: 'Absorb it', detail: 'Keep prices as they are until June.', result: '17.2%', breach: true,
        headline: 'Rule check: this breaks your 18% margin floor.',
        body: 'A 9% duty on imported cost takes gross margin from 24% to about 17.2% on every EU order until the June renewals.',
        tradeOff: 'Every distributor stays calm. You give up margin for a quarter.', reversible: 'Hard to undo. The margin is spent once orders ship.', check: 'Is a quarter below the floor acceptable, and who signs off?' },
      { label: 'Add a surcharge', detail: '5% for the two smaller distributors.', result: '19.6%', breach: false,
        headline: 'Holds your floor, with a relationship to watch.',
        body: 'A 5% surcharge for the two smaller distributors, with the largest on its fixed contract, keeps blended margin at about 19.6%.',
        tradeOff: 'Protects margin. Tests two distributor relationships before renewal.', reversible: 'Easy to undo. Drop the surcharge at renewal.', check: 'Do both contracts actually allow a surcharge?' },
    ],
  },
  {
    key: 'ecommerce', industry: 'E-commerce', company: 'Brightloom Home', initial: 'B', category: 'Cost base',
    signal: 'Your main carrier adds a 22% peak surcharge from November.',
    summary: 'Shipping is about $10 on an average $60 order.',
    rule: 'Profit per order never below $12', today: '$13.80 today',
    question: 'Keep free shipping, or raise the free-shipping threshold?',
    options: [
      { label: 'Keep free shipping', detail: 'Absorb the surcharge through peak season.', result: '$11.60', breach: true,
        headline: 'Rule check: this breaks your $12 per-order floor.',
        body: 'A 22% surcharge on $10 shipping takes profit per order from $13.80 to about $11.60 through peak.',
        tradeOff: 'Conversion stays where it is. Every peak order earns less.', reversible: 'Easy to stop, but peak orders are already shipped.', check: 'How much of your year’s profit lands in peak?' },
      { label: 'Raise the threshold', detail: 'Free shipping from $75 instead of $50.', result: '$13.10', breach: false,
        headline: 'Holds your floor, with conversion to watch.',
        body: 'Fewer orders ship free, so profit per order stays at about $13.10.',
        tradeOff: 'Protects profit. Smaller baskets may convert less.', reversible: 'Easy to undo. Change the threshold back any day.', check: 'What share of orders sit between $50 and $75?' },
    ],
  },
  {
    key: 'marketplace', industry: 'Marketplace', company: 'Tradeloop', initial: 'T', category: 'Competition',
    signal: 'Your main rival cuts its seller fee from 12% to 9%.',
    summary: 'Tradeloop charges sellers 12% today.',
    rule: 'Take rate never below 10%', today: '12% today',
    question: 'Match their fee, or hold it and add value for top sellers?',
    options: [
      { label: 'Match at 9%', detail: 'Cut the fee for every seller.', result: '9%', breach: true,
        headline: 'Rule check: this breaks your 10% take-rate floor.',
        body: 'Matching at 9% puts take rate a full point under the floor you set, on every order.',
        tradeOff: 'Removes the reason to switch. Costs a quarter of your revenue per order.', reversible: 'Hard to undo. Raising a fee back is harder than cutting it.', check: 'How many sellers have actually moved so far?' },
      { label: 'Hold, add faster payouts', detail: 'Next-day payouts for your top sellers.', result: '11.6%', breach: false,
        headline: 'Holds your floor, with sellers to watch.',
        body: 'Next-day payouts cost about 0.4 points, so take rate stays near 11.6%.',
        tradeOff: 'Protects revenue. Some sellers may list on both sites.', reversible: 'Easy to undo. Payout speed can change any month.', check: 'Which of your top 20 sellers also list with the rival?' },
    ],
  },
];

export function DecisionSandbox() {
  const [pick, setPick] = useState<number | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const s = pick === null ? null : scenarios[pick];
  const o = s && choice !== null ? s.options[choice] : null;
  function top() { screen.current?.scrollTo({ top: 0, behavior: 'instant' }); }
  function choose(i: number) { setPick(i); setChoice(null); top(); }
  function reset() { setPick(null); setChoice(null); top(); }

  return <div id="sandbox" className="vs-product-demo vs-sandbox-app" data-hero-layer>
    <div className="vx-app" aria-label="Live VANTAGE sandbox with a fictional company">
      <header className="vx-header">
        <span className="vx-brand"><BrandLogo />Vantage</span>
        <nav aria-label="Sandbox sections"><button aria-current="page">Today</button><button disabled>Signals</button><button disabled>My decisions</button></nav>
        <span className="vx-ask">Ask Advisor</span>
        <span className="vx-company"><span className="vx-avatar">{s?.initial || '?'}</span><span>{s?.company || 'Your company'}</span></span>
      </header>
      <div className="vx-strip"><span>Live sandbox · fictional company · no login</span><button aria-label="Start again" title="Start again" onClick={reset}><RotateCcw size={12} aria-hidden="true" /></button></div>
      <div ref={screen} className="vx-screen" tabIndex={0} aria-label="Sandbox screen" aria-live="polite">

        {!s && <>
          <span className="vx-date">Step 1 of 2</span>
          <h2>What kind of company do you run?</h2>
          <p className="vx-sub">Pick the closest. You’ll see one real-world change read against that company’s own rule, then make the call.</p>
          <div className="vs-sb-industries">{scenarios.map((x, i) => <button key={x.key} onClick={() => choose(i)}><strong>{x.industry}</strong><span>{x.company}</span><ArrowRight size={14} aria-hidden="true" /></button>)}</div>
        </>}

        {s && <>
          <span className="vx-date">Today · {s.company}</span>
          <h2>What needs your attention?</h2>
          <p className="vx-sub">One change touches a rule you set. Make the call.</p>
          <article className="vx-card">
            <span className="vx-meta"><Activity size={12} aria-hidden="true" />New · {s.category}</span>
            <h3>{s.signal}</h3>
            <p>{s.summary}</p>
            <span className="vs-sb-source"><FileText size={12} aria-hidden="true" /> Example source</span>
            <div className="vx-rule" />
            <span className="vx-small-strong">Touches your rule</span>
            <div className="vs-sb-rule"><ShieldCheck size={14} aria-hidden="true" /><strong>{s.rule}</strong><span>{s.today}</span></div>
          </article>
          <div className="vx-section-head"><strong>Your call</strong></div>
          <p className="vs-sb-q">{s.question}</p>
          <div className="vs-sb-choices" role="group" aria-label="Choose a response">{s.options.map((x, i) => <button key={x.label} aria-pressed={choice === i} onClick={() => setChoice(i)}><strong>{x.label}</strong><span>{x.detail}</span></button>)}</div>
          {!o && <p className="vs-sb-hint">Pick one. VANTAGE checks it against your rule before you commit.</p>}
          {o && <>
            <div className={'vs-sb-alert' + (o.breach ? ' is-breach' : '')}>{o.breach ? <AlertTriangle size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}<div><strong>{o.headline}</strong><p>{o.body}</p></div><span className="vs-sb-figure">{o.result}</span></div>
            <div className="vx-card vx-card-tight vs-sb-premortem">
              <span className="vx-small-strong">Pre-mortem</span>
              <dl><div><dt>Trade-off</dt><dd>{o.tradeOff}</dd></div><div><dt>Reversible?</dt><dd>{o.reversible}</dd></div><div><dt>Check before you commit</dt><dd>{o.check}</dd></div></dl>
            </div>
            <div className="vs-sb-actions"><Link className="vs-button" href="/book">Stress-test your own decision <ArrowUpRight size={15} aria-hidden="true" /></Link><button className="vx-link" onClick={() => setChoice(null)}>Try the other option</button><button className="vx-link" onClick={reset}>Pick another industry</button></div>
          </>}
        </>}
      </div>
    </div>
  </div>;
}
