'use client';

import { useState } from 'react';
import { ArrowUpRight, Clock, CalendarDays, MessageSquare } from 'lucide-react';
import { CalScheduler } from './CalScheduler';

function schedulerUrl(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const googleBooking = (url.hostname === 'calendar.google.com' && /^\/calendar\/appointments\/schedules\/[A-Za-z0-9_-]+\/?$/.test(url.pathname))
      || (url.hostname === 'calendar.app.google' && /^\/[A-Za-z0-9_-]+\/?$/.test(url.pathname));
    if (!googleBooking && !['calendly.com', 'outlook.office.com', 'outlook.office365.com', 'book.ms', 'bookings.microsoft.com', 'bookings.cloud.microsoft'].includes(url.hostname)) return null;
    return url.toString();
  } catch { return null; }
}

/** calLink is a Cal.com path such as "name/event". When set, it is used instead of bookingUrl. */
export function MeetingBooking({ bookingUrl, calLink }: { bookingUrl?: string; calLink?: string }) {
  const url = calLink ? `https://cal.com/${calLink}` : schedulerUrl(bookingUrl);
  const [open, setOpen] = useState(false);
  return <>
    <section className="vs-container vs-page-hero"><span className="vs-kicker">30 minutes · Video call</span><h1>Bring the question.<br /><em>Let’s work through it.</em></h1><p>A 30-minute call with Bita, VANTAGE’s founder. Bring what you’re building and one decision you’re facing. We’ll run it through the product together. If it fits, you can start the same week.</p></section>
    <section className="vs-container vs-page-section vs-meeting-layout">
      <div><span className="vs-kicker">A useful first conversation</span><h2>Your business.<br /><em>One real decision.</em></h2><div className="vs-meeting-agenda">
        <article><Clock size={20} aria-hidden="true" /><div><h3>30 minutes, focused</h3><p>Your business, the change you’re watching and what you need to decide.</p></div></article>
        <article><MessageSquare size={20} aria-hidden="true" /><div><h3>A direct conversation</h3><p>Ask questions, see the workspace, and talk openly about where it fits or falls short.</p></div></article>
        <article><CalendarDays size={20} aria-hidden="true" /><div><h3>Agree on the next step</h3><p>If it fits, start on the retainer with one decision to work on. 30-day money-back guarantee.</p></div></article>
      </div></div>
      <div className="vs-meeting-card"><span className="vs-kicker">Call with the founder</span><h3>Let’s start with context.</h3><p>When booking, share your name, work email, company website and the decision you want to discuss. Keep confidential customer records and passwords out.</p>
        {url ? <><button className="vs-button" onClick={() => { setOpen(true); requestAnimationFrame(() => document.getElementById('founder-scheduler')?.scrollIntoView({ behavior: 'instant', block: 'start' })); }} aria-expanded={open} aria-controls="founder-scheduler">Choose an available time <ArrowUpRight size={17} /></button><p className="vs-meeting-fine">The calendar shows current availability in your time zone. Your confirmation includes the meeting details.</p><a className="vs-text-link" href={url} target="_blank" rel="noopener noreferrer">Open the booking page in a new tab <ArrowUpRight size={15} /></a><a className="vs-text-link" href="mailto:bita@vantage.ceo?subject=VANTAGE%20call">Booking not loading? Request a time by email <ArrowUpRight size={15} /></a></> : <><a className="vs-button" href="mailto:bita@vantage.ceo?subject=VANTAGE%20%E2%80%94%2030-minute%20conversation&body=Name%3A%20%0AWork%20email%3A%20%0APhone%20(with%20country%20code)%3A%20%0ACompany%20and%20website%3A%20%0ARole%3A%20%0ADecision%20to%20discuss%3A%20%0APreferred%20times%20and%20time%20zone%3A%20">Request a time by email <ArrowUpRight size={17} /></a><p className="vs-meeting-fine">Online scheduling is being connected. For now, send your details and preferred times. Your meeting is confirmed when Bita replies.</p></>}
      </div>
    </section>
    {url && open && <section id="founder-scheduler" className="vs-container vs-scheduler" aria-label="Book a 30-minute meeting with the founder">{calLink ? <CalScheduler calLink={calLink} /> : <iframe title="VANTAGE founder meeting booking calendar" src={url} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}<p>Can’t see the calendar? <a href={url} target="_blank" rel="noopener noreferrer">Open the booking page.</a></p></section>}
  </>;
}
