'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, ArrowUpRight, CalendarClock, Check, FileText, RotateCcw } from 'lucide-react';
import { BrandLogo } from '@/components/vantage/brand-logo';

// Public sandbox in the look of the signed-in app. Fictional companies and plain arithmetic only:
// no login, no API calls, no AI output. The visitor picks an industry, sets their own numbers,
// makes the call and sees the rule check, the cost in dollars, the pre-mortem and the review date.

type Range = { label: string; min: number; max: number; step: number; value: number };
type Numbers = { revenue: number; change: number; floor: number };
type Option = {
  label: string; detail: (n: Numbers) => string; calc: (n: Numbers) => number; how: (n: Numbers, r: string) => string;
  tradeOff: string; reversible: string; check: string;
};
type Scenario = {
  key: string; industry: string; company: string; initial: string; category: string;
  signal: (n: Numbers) => string; summary: string; question: string;
  metric: string; unit: '%' | '$'; today: number; perYear: (n: Numbers, drop: number) => number;
  revenue: Range; change: Range; floor: Range; options: [Option, Option];
};

const pct = (v: number) => `${(Math.round(v * 10) / 10).toString()}%`;
const usd = (v: number) => `$${v.toFixed(2)}`;
const money = (v: number) => v >= 1e6 ? `$${(Math.round(v / 1e5) / 10).toString()}M` : `$${Math.round(v / 1000).toLocaleString('en-US')}K`;

const scenarios: Scenario[] = [
  {
    key: 'software', industry: 'Software', company: 'Northline Analytics', initial: 'N', category: 'Cost base',
    signal: n => `Your cloud provider raises compute prices ${n.change}% from May 1.`,
    summary: 'Hosting is about 20% of revenue. Gross margin is 73% today.',
    question: 'Absorb the increase, or move heavy users to usage pricing?',
    metric: 'Gross margin', unit: '%', today: 73, perYear: (n, drop) => n.revenue * 1e6 * drop / 100,
    revenue: { label: 'Annual revenue', min: 1, max: 50, step: 1, value: 8 },
    change: { label: 'Compute price rise', min: 5, max: 40, step: 1, value: 18 },
    floor: { label: 'Your margin floor', min: 55, max: 72, step: 1, value: 70 },
    options: [
      { label: 'Absorb it', detail: () => 'Keep every plan as it is.', calc: n => 73 - 0.2 * n.change,
        how: (n, r) => `A ${n.change}% rise on hosting worth 20% of revenue takes margin from 73% to about ${r}.`,
        tradeOff: 'No customer sees a change. Margin pays for it.', reversible: 'Hard to undo. The margin is spent every month it runs.', check: 'Can you cut hosting cost before May instead?' },
      { label: 'Usage pricing for heavy users', detail: () => 'Your 12 largest accounts pay for what they use.', calc: n => 73 - 0.05 * n.change,
        how: (_n, r) => `Your heaviest users carry about three quarters of the increase, so margin lands near ${r}.`,
        tradeOff: 'Protects margin. Your largest accounts may push back at renewal.', reversible: 'Partly. Pricing changes are hard to walk back with the same customers.', check: 'How many of the 12 renew in the next six months?' },
    ],
  },
  {
    key: 'manufacturing', industry: 'Manufacturing & trade', company: 'Halden Components', initial: 'H', category: 'Tariffs',
    signal: n => `The EU adds a ${n.change}% duty on imported steel fasteners from April 1.`,
    summary: 'Two of three distributor contracts allow a surcharge. Gross margin is 24% today.',
    question: 'Absorb the duty, or add a surcharge?',
    metric: 'Gross margin', unit: '%', today: 24, perYear: (n, drop) => n.revenue * 1e6 * drop / 100,
    revenue: { label: 'Annual revenue', min: 2, max: 100, step: 1, value: 20 },
    change: { label: 'New duty', min: 2, max: 25, step: 1, value: 9 },
    floor: { label: 'Your margin floor', min: 10, max: 23, step: 1, value: 18 },
    options: [
      { label: 'Absorb it', detail: () => 'Keep prices as they are until June.', calc: n => 24 - 0.76 * n.change,
        how: (n, r) => `A ${n.change}% duty on imported cost takes margin from 24% to about ${r} on every EU order.`,
        tradeOff: 'Every distributor stays calm. You give up margin for a quarter.', reversible: 'Hard to undo. The margin is spent once orders ship.', check: 'Is a quarter below the floor acceptable, and who signs off?' },
      { label: 'Add a surcharge', detail: () => '5% for the two smaller distributors.', calc: n => { const sales = 1 + 0.05 * 0.6; return (sales - 0.76 * (1 + n.change / 100)) / sales * 100; },
        how: (_n, r) => `A 5% surcharge on the 60% of sales that allow it, with the largest on its fixed contract, keeps margin near ${r}.`,
        tradeOff: 'Protects margin. Tests two distributor relationships before renewal.', reversible: 'Easy to undo. Drop the surcharge at renewal.', check: 'Do both contracts actually allow a surcharge?' },
    ],
  },
  {
    key: 'ecommerce', industry: 'E-commerce', company: 'Brightloom Home', initial: 'B', category: 'Cost base',
    signal: n => `Your main carrier adds a ${n.change}% peak surcharge from November.`,
    summary: 'Shipping is about $10 on an average $60 order. Profit per order is $13.80 today.',
    question: 'Keep free shipping, or raise the free-shipping threshold?',
    metric: 'Profit per order', unit: '$', today: 13.8, perYear: (n, drop) => n.revenue * 1e6 / 60 * drop,
    revenue: { label: 'Annual revenue', min: 1, max: 50, step: 1, value: 6 },
    change: { label: 'Carrier surcharge', min: 5, max: 40, step: 1, value: 22 },
    floor: { label: 'Your per-order floor', min: 8, max: 13.5, step: 0.5, value: 12 },
    options: [
      { label: 'Keep free shipping', detail: () => 'Absorb the surcharge through peak season.', calc: n => 13.8 - 10 * n.change / 100,
        how: (n, r) => `A ${n.change}% surcharge on $10 shipping takes profit per order from $13.80 to about ${r}.`,
        tradeOff: 'Conversion stays where it is. Every peak order earns less.', reversible: 'Easy to stop, but peak orders are already shipped.', check: 'How much of your year’s profit lands in peak?' },
      { label: 'Raise the threshold', detail: () => 'Free shipping from $75 instead of $50.', calc: n => 13.8 - 10 * n.change / 100 * 0.32,
        how: (_n, r) => `About 2 in 3 orders now pay their own shipping, so profit per order stays near ${r}.`,
        tradeOff: 'Protects profit. Smaller baskets may convert less.', reversible: 'Easy to undo. Change the threshold back any day.', check: 'What share of orders sit between $50 and $75?' },
    ],
  },
  {
    key: 'marketplace', industry: 'Marketplace', company: 'Tradeloop', initial: 'T', category: 'Competition',
    signal: n => `Your main rival cuts its seller fee from 12% to ${n.change}%.`,
    summary: 'Tradeloop charges sellers 12% today.',
    question: 'Match their fee, or hold it and add value for top sellers?',
    metric: 'Take rate', unit: '%', today: 12, perYear: (n, drop) => n.revenue * 1e6 * drop / 100,
    revenue: { label: 'Yearly sales through you', min: 5, max: 200, step: 5, value: 40 },
    change: { label: 'Rival’s new fee', min: 5, max: 11, step: 0.5, value: 9 },
    floor: { label: 'Your take-rate floor', min: 7, max: 11.5, step: 0.5, value: 10 },
    options: [
      { label: 'Match their fee', detail: n => `Cut the fee to ${n.change}% for every seller.`, calc: n => n.change,
        how: (_n, r) => `Matching puts your take rate at ${r} on every order.`,
        tradeOff: 'Removes the reason to switch. Costs revenue on every order.', reversible: 'Hard to undo. Raising a fee back is harder than cutting it.', check: 'How many sellers have actually moved so far?' },
      { label: 'Hold, add faster payouts', detail: () => 'Next-day payouts for your top sellers.', calc: () => 11.6,
        how: (_n, r) => `Next-day payouts cost about 0.4 points, so take rate stays near ${r}.`,
        tradeOff: 'Protects revenue. Some sellers may list on both sites.', reversible: 'Easy to undo. Payout speed can change any month.', check: 'Which of your top 20 sellers also list with the rival?' },
    ],
  },
];

function reviewDate() {
  const d = new Date(); d.setDate(d.getDate() + 90);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

export function DecisionSandbox() {
  const [pick, setPick] = useState<number | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [nums, setNums] = useState<Numbers | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const s = pick === null ? null : scenarios[pick];
  const n = nums;
  const fmt = (v: number) => (s?.unit === '$' ? usd(v) : pct(v));

  function keepInView() {
    const el = root.current; if (!el) return;
    const screen = el.querySelector<HTMLElement>('.vx-screen');
    if (screen && screen.scrollHeight > screen.clientHeight + 1) { screen.scrollTop = 0; return; }
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }
  function choose(i: number) {
    const x = scenarios[i];
    setPick(i); setChoice(null); setNums({ revenue: x.revenue.value, change: x.change.value, floor: x.floor.value });
    requestAnimationFrame(keepInView);
  }
  function reset() { setPick(null); setChoice(null); setNums(null); requestAnimationFrame(keepInView); }
  function set(key: keyof Numbers, v: number) { setNums(cur => (cur ? { ...cur, [key]: v } : cur)); }

  const results = s && n ? s.options.map(o => o.calc(n)) : [];
  const o = s && n && choice !== null ? s.options[choice] : null;
  const r = choice !== null ? results[choice] : 0;
  const breach = !!(o && n && r < n.floor - 1e-9);
  const drop = s ? Math.max(0, s.today - r) : 0;
  const cost = s && n && o ? s.perYear(n, drop) : 0;
  const revenueText = (v: number) => (v >= 1000 ? money(v * 1e6) : `$${v}M`);

  const slider = (key: keyof Numbers, range: Range, shown: string) => <label className="vs-sb-input">
    <span>{range.label}</span><strong>{shown}</strong>
    <input type="range" min={range.min} max={range.max} step={range.step} value={n ? n[key] : range.value} onChange={e => set(key, Number(e.target.value))} aria-label={range.label} />
  </label>;

  return <div id="sandbox" ref={root} className="vs-product-demo vs-sandbox-app" data-hero-layer>
    <div className="vx-app" aria-label="Live VANTAGE sandbox with a fictional company">
      <header className="vx-header">
        <span className="vx-brand"><BrandLogo />Vantage</span>
        <nav aria-label="Sandbox sections"><button aria-current="page">Today</button><button disabled>Signals</button><button disabled>My decisions</button></nav>
        <span className="vx-ask">Ask Advisor</span>
        <span className="vx-company"><span className="vx-avatar">{s?.initial || '?'}</span><span>{s?.company || 'Your company'}</span></span>
      </header>
      <div className="vx-strip"><span>Live sandbox · fictional company · no login</span>{s && <button aria-label="Start again" title="Start again" onClick={reset}><RotateCcw size={12} aria-hidden="true" /></button>}</div>
      <div className="vx-screen" aria-live="polite">

        {!s && <>
          <span className="vx-date">Step 1 of 3</span>
          <h2>What kind of company do you run?</h2>
          <p className="vx-sub">Pick the closest. You’ll set your own numbers, make a call and see what it would cost before you commit.</p>
          <div className="vs-sb-industries">{scenarios.map((x, i) => <button key={x.key} onClick={() => choose(i)}><strong>{x.industry}</strong><span>{x.company}</span><ArrowRight size={14} aria-hidden="true" /></button>)}</div>
        </>}

        {s && n && <>
          <span className="vx-date">Step {o ? 3 : 2} of 3 · {s.company}</span>
          <h2>What needs your attention?</h2>
          <p className="vx-sub">One change touches a rule you set. Move the numbers to match your business.</p>
          <article className="vx-card">
            <span className="vx-meta"><Activity size={12} aria-hidden="true" />New · {s.category}</span>
            <h3>{s.signal(n)}</h3>
            <p>{s.summary}</p>
            <span className="vs-sb-source"><FileText size={12} aria-hidden="true" /> Example source</span>
            <p className="vs-sb-rule"><span>Your rule</span>{s.metric} never below {fmt(n.floor)}</p>
          </article>

          <div className="vs-sb-inputs" role="group" aria-label="Your numbers">
            {slider('revenue', s.revenue, revenueText(n.revenue))}
            {slider('change', s.change, s.key === 'marketplace' ? pct(n.change) : `${n.change}%`)}
            {slider('floor', s.floor, fmt(n.floor))}
          </div>

          <div className="vx-section-head"><strong>Your call</strong></div>
          <p className="vs-sb-q">{s.question}</p>
          <div className="vs-sb-choices" role="group" aria-label="Choose a response">{s.options.map((x, i) => <button key={x.label} aria-pressed={choice === i} onClick={() => setChoice(i)}><strong>{x.label}</strong><span>{x.detail(n)}</span>{choice !== null && <em className={results[i] < n.floor - 1e-9 ? 'is-under' : ''}>{fmt(results[i])}</em>}</button>)}</div>
          {!o && <p className="vs-sb-hint">Pick one. VANTAGE checks it against your rule before you commit.</p>}
          {o && <>
            <div className={'vs-sb-alert' + (breach ? ' is-breach' : '')}>
              {breach ? <AlertTriangle size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              <div>
                <strong>{breach ? `This breaks your rule: ${fmt(r)} is under your ${fmt(n.floor)} floor.` : `This holds your ${fmt(n.floor)} floor.`}</strong>
                <p>{o.how(n, fmt(r))}</p>
                {cost > 0 && <p className="vs-sb-cost">At {revenueText(n.revenue)} a year, that’s about <b>{money(cost)}</b> less profit a year than today.</p>}
              </div>
              <span className="vs-sb-figure">{fmt(r)}</span>
            </div>
            <div className="vx-card vx-card-tight vs-sb-premortem">
              <span className="vx-small-strong">Pre-mortem</span>
              <dl><div><dt>Trade-off</dt><dd>{o.tradeOff}</dd></div><div><dt>Reversible?</dt><dd>{o.reversible}</dd></div><div><dt>Check before you commit</dt><dd>{o.check}</dd></div></dl>
            </div>
            <p className="vs-sb-review"><CalendarClock size={14} aria-hidden="true" />If you make this call, VANTAGE asks you on {reviewDate()} what actually happened, so the next call starts from the facts.</p>
            <div className="vs-sb-actions"><Link className="vs-button" href="/book">Stress-test your own decision <ArrowUpRight size={15} aria-hidden="true" /></Link><button className="vx-link" onClick={() => setChoice(choice === 0 ? 1 : 0)}>Try the other option</button><button className="vx-link" onClick={reset}>Pick another industry</button></div>
          </>}
        </>}
      </div>
    </div>
  </div>;
}
