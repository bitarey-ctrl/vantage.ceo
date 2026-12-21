'use client';
import { useState } from 'react';

// Ongoing plan price with a monthly / annual switch (pricing page).
export function PlanToggle() {
  const [annual, setAnnual] = useState(false);
  return <>
    <div className="vs-plan-toggle" role="group" aria-label="Billing period">
      <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>Monthly</button>
      <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>Annual <span>Save 20%</span></button>
    </div>
    <p className="vs-pcard-price" aria-live="polite">{annual ? '$9,600' : '$1,000'}<span>{annual ? ' / year' : ' / month'}</span></p>
    <p className="vs-pcard-annual">{annual ? 'Paid upfront. Works out to $800 a month.' : 'Cancel any time.'}</p>
  </>;
}
