import { getConsent } from './consent';

export const ATTR_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
export const CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'li_fat_id', 'fbclid'] as const;

export interface Touch {
  params: Record<string, string>;
  landing: string;
  referrer: string;
  at: string;
}
export interface Attribution { first?: Touch; last?: Touch }

const SESSION_KEY = 'rf_attr';
const PERSIST_KEY = 'rf_attr_persist';

function read(storage: Storage, key: string): Attribution {
  try { return JSON.parse(storage.getItem(key) || '{}') as Attribution; } catch { return {}; }
}

/**
 * Captures campaign parameters on landing. Session storage is used so the form the visitor
 * is about to submit carries its source. Cross-session persistence happens only after consent.
 * Click IDs are stored only when measurement consent is granted.
 */
export function captureAttribution() {
  const url = new URL(window.location.href);
  const consent = getConsent();
  const params: Record<string, string> = {};
  ATTR_PARAMS.forEach((k) => { const v = url.searchParams.get(k); if (v) params[k] = v.slice(0, 120); });
  if (consent === 'granted') CLICK_IDS.forEach((k) => { const v = url.searchParams.get(k); if (v) params[k] = v.slice(0, 200); });

  const externalReferrer = document.referrer && !document.referrer.startsWith(window.location.origin) ? new URL(document.referrer).origin : '';
  const hasSignal = Object.keys(params).length > 0 || externalReferrer;
  const attr = read(sessionStorage, SESSION_KEY);
  const persisted = consent === 'granted' ? read(localStorage, PERSIST_KEY) : {};
  if (!attr.first && persisted.first) attr.first = persisted.first;

  const touch: Touch = { params, landing: url.pathname, referrer: externalReferrer, at: new Date().toISOString() };
  if (!attr.first) attr.first = touch;
  if (hasSignal) attr.last = touch;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(attr));
    if (consent === 'granted') localStorage.setItem(PERSIST_KEY, JSON.stringify(attr));
  } catch { /* storage unavailable */ }
}

export function getAttribution(): Attribution {
  try { return read(sessionStorage, SESSION_KEY); } catch { return {}; }
}
