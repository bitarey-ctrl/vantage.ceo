import { createHmac, timingSafeEqual } from 'crypto';

// Polar billing helpers. No SDK: three REST calls and Standard Webhooks signature checks.
// Env: POLAR_ACCESS_TOKEN (checkouts:write, customer_sessions:write), POLAR_WEBHOOK_SECRET,
// optional POLAR_SERVER=sandbox for testing against sandbox-api.polar.sh.

export type BillingPlan = 'starter' | 'monthly' | 'annual';

// Product IDs from the vantageceo organization on polar.sh (not secret). Override per env if needed.
export const POLAR_PRODUCTS: Record<BillingPlan, string> = {
  starter: process.env.POLAR_PRODUCT_STARTER || '03d6e1ea-b4aa-4a49-b2cf-ed80f6d84d10',
  monthly: process.env.POLAR_PRODUCT_MONTHLY || 'e7c1cdb6-3acc-44ee-9d85-112a93925989',
  annual: process.env.POLAR_PRODUCT_ANNUAL || '4c2b04bd-098b-4d18-b7c7-498f0cc64448',
};

export function planForProduct(productId: string | null | undefined): BillingPlan | null {
  const hit = (Object.keys(POLAR_PRODUCTS) as BillingPlan[]).find(k => POLAR_PRODUCTS[k] === productId);
  return hit ?? null;
}

export function isBillingPlan(v: unknown): v is BillingPlan {
  return v === 'starter' || v === 'monthly' || v === 'annual';
}

const apiBase = () => (process.env.POLAR_SERVER === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh');

export function polarConfigured() {
  return Boolean(process.env.POLAR_ACCESS_TOKEN);
}

async function polar<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(apiBase() + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Polar ${path} ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json() as Promise<T>;
}

export async function createCheckout(input: { plan: BillingPlan; origin: string; userId?: string; email?: string | null }) {
  const body: Record<string, unknown> = {
    products: [POLAR_PRODUCTS[input.plan]],
    success_url: `${input.origin}/app?paid=1&checkout_id={CHECKOUT_ID}`,
    return_url: `${input.origin}/pricing`,
    metadata: { plan: input.plan, ...(input.userId ? { user_id: input.userId } : {}) },
  };
  if (input.userId) body.external_customer_id = input.userId;
  if (input.email) body.customer_email = input.email;
  return polar<{ id: string; url: string }>('/v1/checkouts/', body);
}

export async function createPortalSession(userId: string) {
  return polar<{ customer_portal_url: string }>('/v1/customer-sessions/', { external_customer_id: userId });
}

// Standard Webhooks: HMAC-SHA256 over `${id}.${timestamp}.${body}`, header "v1,<base64>" (space-separated list).
// Polar's own SDK uses the secret's UTF-8 bytes as the key; a "whsec_" base64 secret is accepted too.
export function verifyWebhook(rawBody: string, headers: Headers, secret: string): boolean {
  const id = headers.get('webhook-id');
  const ts = headers.get('webhook-timestamp');
  const sigHeader = headers.get('webhook-signature');
  if (!id || !ts || !sigHeader || !secret) return false;
  const age = Math.abs(Date.now() / 1000 - Number(ts));
  if (!Number.isFinite(age) || age > 300) return false;
  const keys: Buffer[] = [Buffer.from(secret, 'utf8')];
  if (secret.startsWith('whsec_')) keys.push(Buffer.from(secret.slice(6), 'base64'));
  const signed = `${id}.${ts}.${rawBody}`;
  const given = sigHeader.split(' ').map(s => s.split(',')).filter(p => p[0] === 'v1' && p[1]).map(p => Buffer.from(p[1], 'base64'));
  return keys.some(key => {
    const expected = createHmac('sha256', key).update(signed).digest();
    return given.some(g => g.length === expected.length && timingSafeEqual(g, expected));
  });
}
