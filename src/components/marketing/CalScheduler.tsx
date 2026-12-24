'use client';

import { useEffect, useRef, useState } from 'react';

const ORIGIN = 'https://app.cal.com';
const NAMESPACE = 'founder-call';

type CalFn = ((...args: unknown[]) => void) & { q?: unknown[]; ns?: Record<string, CalFn>; loaded?: boolean };
declare global { interface Window { Cal?: CalFn } }

/** Cal.com's own loader: queues calls until embed.js is ready. */
function loadCal(onError: () => void): CalFn {
  if (window.Cal?.loaded) return window.Cal;
  const queue = (target: CalFn, args: unknown[]) => { (target.q ??= []).push(args); };
  const cal: CalFn = (...args: unknown[]) => {
    if (args[0] === 'init' && typeof args[1] === 'string') {
      const api: CalFn = (...inner: unknown[]) => queue(api, inner);
      api.q = [];
      cal.ns![args[1]] = cal.ns![args[1]] || api;
      queue(cal.ns![args[1]], args);
      queue(cal, ['initNamespace', args[1]]);
      return;
    }
    queue(cal, args);
  };
  cal.ns = {}; cal.q = []; cal.loaded = true;
  window.Cal = cal;
  const script = document.createElement('script');
  script.src = `${ORIGIN}/embed/embed.js`;
  script.async = true;
  script.onerror = () => { script.remove(); delete window.Cal; onError(); };
  document.head.appendChild(script);
  return cal;
}

/** Inline Cal.com calendar that follows the site's day/night switch. */
export function CalScheduler({ calLink }: { calLink: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const site = element.closest<HTMLElement>('.vsite');
    const theme = () => (site?.dataset.theme === 'night' ? 'dark' : 'light');
    const accent = () => (site ? getComputedStyle(site).getPropertyValue('--brand-accent').trim() : '');

    const mount = document.createElement('div');
    element.appendChild(mount);
    const cal = loadCal(() => setFailed(true));
    if (!cal.ns?.[NAMESPACE]) cal('init', NAMESPACE, { origin: ORIGIN });
    const api = () => window.Cal?.ns?.[NAMESPACE];
    const paint = () => api()?.('ui', {
      theme: theme(),
      cssVarsPerTheme: { light: { 'cal-brand': accent() }, dark: { 'cal-brand': accent() } },
      hideEventTypeDetails: false,
      layout: 'month_view',
    });
    api()?.('inline', { elementOrSelector: mount, calLink, config: { layout: 'month_view', theme: theme() } });
    paint();

    const observer = new MutationObserver(paint);
    if (site) observer.observe(site, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { observer.disconnect(); mount.remove(); };
  }, [calLink]);

  return <>
    <div ref={host} className="vs-cal" />
    {failed && <p role="status">The calendar didn’t load. Use the booking page link below.</p>}
  </>;
}
