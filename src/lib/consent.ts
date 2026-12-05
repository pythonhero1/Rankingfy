export type ConsentState = 'granted' | 'denied' | 'unset';
const KEY = 'rf_consent_v1';

export function getConsent(): ConsentState {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : 'unset';
  } catch { return 'unset'; }
}

export function setConsent(state: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, state); } catch { /* storage unavailable */ }
  if (state === 'denied') {
    try { localStorage.removeItem('rf_attr_persist'); } catch { /* noop */ }
  }
  window.dispatchEvent(new CustomEvent('rf:consent', { detail: state }));
}
