'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, Check, FileText, RotateCcw } from 'lucide-react';

// Public sandbox: a fictional company and fixed arithmetic. No login, no API calls, no AI output.
// Halden Components (fictional): 24% gross margin today, an 18% margin floor, a 9% EU duty on
// imported cost from April 1. Two smaller distributors (60% of EU revenue) allow a surcharge;
// the largest (40%) is on a fixed contract until June.
type Choice = 'absorb' | 'surcharge';

const results: Record<Choice, { margin: string; breach: boolean; title: string; body: string; tradeOff: string; reversible: string; check: string }> = {
  absorb: {
    margin: '17.2%', breach: true,
    title: 'Alert: the duty breaches your 18% margin floor.',
    body: 'Absorbing a 9% duty on imported cost takes gross margin from 24% to about 17.2% on every EU order until the June renewals.',
    tradeOff: 'You keep every distributor calm and give up margin for a quarter.',
    reversible: 'Hard to undo. The margin is spent once orders ship.',
    check: 'Is a quarter below the floor acceptable, and who signs off on it?',
  },
  surcharge: {
    margin: '19.6%', breach: false,
    title: 'Holds the floor, with a relationship to watch.',
    body: 'A 5% surcharge for the two smaller distributors, while the largest stays on its fixed contract, keeps blended margin at about 19.6%.',
    tradeOff: 'You protect margin and test two distributor relationships before renewal.',
    reversible: 'Easy to undo. Drop the surcharge at renewal if volume slips.',
    check: 'Do those two contracts actually allow a surcharge?',
  },
};

export function DecisionSandbox() {
  const [choice, setChoice] = useState<Choice | null>(null);
  const result = choice ? results[choice] : null;
  return <div id="sandbox" className="vs-sandbox" data-hero-layer>
    <div className="vs-sandbox-bar"><span className="vs-sandbox-brand">VANTAGE</span><span>Live sandbox · Halden Components (fictional company)</span></div>
    <div className="vs-sandbox-grid">
      <div className="vs-sandbox-col">
        <span className="vs-kicker">What changed outside</span>
        <div className="vs-sandbox-card"><span className="vs-sandbox-tag">Tariffs</span><h3>The EU adds a 9% duty on imported steel fasteners from April 1.</h3><p className="vs-sandbox-source"><FileText size={13} aria-hidden="true" /> Example trade journal</p></div>
        <span className="vs-kicker">Your rules inside</span>
        <ul className="vs-sandbox-rules">
          <li><span>Gross margin floor</span><strong>18%</strong></li>
          <li><span>Gross margin today</span><strong>24%</strong></li>
          <li><span>Price changes inside signed contracts</span><strong>Two of three allow it</strong></li>
        </ul>
      </div>
      <div className="vs-sandbox-col">
        <span className="vs-kicker">Your call</span>
        <h3 className="vs-sandbox-q">Absorb the duty, or add a surcharge?</h3>
        <div className="vs-sandbox-choices" role="group" aria-label="Choose a response">
          <button type="button" aria-pressed={choice === 'absorb'} onClick={() => setChoice('absorb')}><strong>Absorb it</strong><span>Keep prices as they are until June.</span></button>
          <button type="button" aria-pressed={choice === 'surcharge'} onClick={() => setChoice('surcharge')}><strong>Add a surcharge</strong><span>5% for the two smaller distributors.</span></button>
        </div>
        <div className="vs-sandbox-result" aria-live="polite">
          {!result && <p className="vs-sandbox-empty">Pick a response. VANTAGE stress-tests it against your rules before you commit.</p>}
          {result && <>
            <div className={'vs-sandbox-alert' + (result.breach ? ' is-breach' : '')}>{result.breach ? <AlertTriangle size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}<div><strong>{result.title}</strong><p>{result.body}</p></div><span className="vs-sandbox-margin">{result.margin}<small>margin</small></span></div>
            <dl className="vs-sandbox-premortem">
              <div><dt>Trade-off</dt><dd>{result.tradeOff}</dd></div>
              <div><dt>Reversible?</dt><dd>{result.reversible}</dd></div>
              <div><dt>Check before you commit</dt><dd>{result.check}</dd></div>
            </dl>
            <div className="vs-sandbox-actions"><Link className="vs-button" href="/book">Stress-test your own decision <ArrowUpRight size={15} aria-hidden="true" /></Link><button type="button" className="vs-text-link" onClick={() => setChoice(null)}><RotateCcw size={14} aria-hidden="true" /> Try again</button></div>
          </>}
        </div>
      </div>
    </div>
  </div>;
}
