/**
 * Shared lead contract used by every audit, campaign, contact and newsletter entry point.
 * The same validation runs in the browser (for instant feedback) and on the server (authoritative).
 */
export type FormType = 'audit' | 'contact' | 'newsletter';

export const GOALS = [
  ['enquiries', 'More qualified enquiries'],
  ['sales', 'Grow online sales'],
  ['recover', 'Recover lost organic traffic'],
  ['migration', 'Plan or protect a site migration'],
  ['ai', 'Understand visibility in AI answers'],
  ['local', 'Improve local and Maps visibility'],
  ['international', 'Expand into new markets'],
  ['other', 'Something else'],
] as const;

export const MARKETS = [
  ['london', 'London'],
  ['uk-region', 'A UK region or city outside London'],
  ['uk-wide', 'UK-wide'],
  ['international', 'International / multiple countries'],
  ['unsure', 'Not sure yet'],
] as const;

export interface LeadInput {
  formType: FormType;
  leadId: string;
  source: string;
  website?: string;
  goal?: string;
  details?: string;
  name?: string;
  email: string;
  company?: string;
  market?: string;
  message?: string;
  consent: boolean;
  attribution?: string;
  /** Optional JSON summary of the instant website snapshot the visitor ran. */
  snapshot?: string;
  startedAt?: number;
  /** honeypot */
  fax?: string;
}

export type FieldErrors = Partial<Record<keyof LeadInput, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LEAD_ID = /^[a-zA-Z0-9-]{8,64}$/;

export function normaliseWebsite(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!u.hostname.includes('.') || u.hostname.length < 4) return null;
    return u.origin + (u.pathname === '/' ? '' : u.pathname);
  } catch { return null; }
}

export function validateStep(formType: FormType, step: 1 | 2 | 'all', d: Partial<LeadInput>): FieldErrors {
  const e: FieldErrors = {};
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const needStep1 = step === 1 || step === 'all';
  const needStep2 = step === 2 || step === 'all';

  if (formType === 'audit' && needStep1) {
    if (!s(d.website)) e.website = 'Enter your website address, for example yourcompany.co.uk.';
    else if (!normaliseWebsite(s(d.website))) e.website = 'That doesn’t look like a website address. Try yourcompany.co.uk.';
    if (!GOALS.some(([k]) => k === s(d.goal))) e.goal = 'Choose the goal that fits best.';
    if (s(d.details).length > 1500) e.details = 'Please keep this under 1,500 characters.';
  }
  if (needStep2 || formType !== 'audit') {
    if (formType !== 'newsletter') {
      if (s(d.name).length < 2) e.name = 'Enter your name.';
      if (s(d.name).length > 120) e.name = 'Please shorten your name to 120 characters.';
    }
    if (!s(d.email)) e.email = 'Enter your email address.';
    else if (!EMAIL.test(s(d.email)) || s(d.email).length > 200) e.email = 'Enter an email address like name@company.co.uk.';
    if (formType === 'audit' && !MARKETS.some(([k]) => k === s(d.market))) e.market = 'Choose your main market.';
    if (formType === 'contact') {
      if (s(d.message).length < 10) e.message = 'Tell us a little more (at least 10 characters).';
      if (s(d.message).length > 3000) e.message = 'Please keep this under 3,000 characters.';
    }
    if (!d.consent) e.consent = formType === 'newsletter'
      ? 'Confirm you’d like to receive the newsletter.'
      : 'Confirm we may contact you about this request.';
  }
  return e;
}

export function isValidLeadId(id: unknown): id is string {
  return typeof id === 'string' && LEAD_ID.test(id);
}

export function newLeadId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
