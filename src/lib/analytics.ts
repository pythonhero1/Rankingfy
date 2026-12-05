import { getConsent } from './consent';

/** Stage names shared across forms, CRM and reporting. */
export type Stage = 'received' | 'qualified' | 'booked' | 'proposal' | 'won';

type Safe = string | number | boolean | undefined;
/** Keys that must never reach analytics. */
const BLOCKED = /name|email|phone|tel|company|website|url|message|goal|notes/i;

declare global { interface Window { dataLayer?: Record<string, Safe>[] } }

/**
 * Pushes a sanitised event to the dataLayer only when measurement consent is granted.
 * No vendor script is loaded in this build: the owner connects an approved analytics
 * tool to the dataLayer after choosing one.
 */
export function track(event: string, data: Record<string, Safe> = {}) {
  if (getConsent() !== 'granted') return false;
  const clean: Record<string, Safe> = { event };
  for (const [k, v] of Object.entries(data)) {
    if (BLOCKED.test(k)) continue;
    // Drop values that look like an email or phone number. Lead IDs are random UUIDs and exempt.
    if (k !== 'lead_id' && typeof v === 'string' && /@|\+?\d[\d\s]{7,}/.test(v)) continue;
    if (k === 'lead_id' && typeof v === 'string' && !/^[a-zA-Z0-9-]{8,64}$/.test(v)) continue;
    clean[k] = v;
  }
  (window.dataLayer = window.dataLayer || []).push(clean);
  return true;
}
