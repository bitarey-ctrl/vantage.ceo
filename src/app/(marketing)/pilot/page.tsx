import { redirect } from 'next/navigation';

// The free pilot became the 14-day free trial. Old /pilot links land on pricing.
export default function PilotRedirect() {
  redirect('/pricing');
}
