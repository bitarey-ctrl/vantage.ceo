'use client';
import { useSyncExternalStore } from 'react';

// Ongoing plan price with a monthly / annual switch (pricing page).
// The switch and the pay link sit in different parts of the card, so they share a tiny store.
let annualChoice = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const setAnnual = (v: boolean) => { annualChoice = v; listeners.forEach(fn => fn()); };
const useAnnual = () => useSyncExternalStore(subscribe, () => annualChoice, () => false);

export function PlanToggle() {
  const annual = useAnnual();
  return <>
    <div className="vs-plan-toggle" role="group" aria-label="Billing period">
      <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
      <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>Annual <span>Save 20%</span></button>
    </div>
    <p className="vs-pcard-price" aria-live="polite">{annual ? '$9,600' : '$1,000'}<span>{annual ? ' / year' : ' / month'}</span></p>
    <p className="vs-pcard-annual">{annual ? 'Paid upfront. Works out to $800 a month.' : 'Cancel any time.'}</p>
  </>;
}

export function PlanPayLink() {
  const annual = useAnnual();
  return <a className="vs-pcard-pay" href={`/api/billing/checkout?plan=${annual ? 'annual' : 'monthly'}`}>
    {annual ? 'Pay $9,600 for the year' : 'Subscribe at $1,000 a month'}
  </a>;
}
