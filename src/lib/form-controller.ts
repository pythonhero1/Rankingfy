import { validateStep, newLeadId, type FieldErrors, type FormType, type LeadInput } from './lead';
import { getAttribution } from './attribution';
import { track } from './analytics';

/**
 * Progressive enhancement for every lead form. Without JavaScript the form posts natively to
 * /api/lead and the server redirects to /thank-you/. With JavaScript we add step-by-step
 * validation, pending state, duplicate-submit protection and retry on server failure.
 */
export function initLeadForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach(setup);
}

function setup(form: HTMLFormElement) {
  if (form.dataset.enhanced) return;
  form.dataset.enhanced = 'true';
  form.noValidate = true;
  const formType = (form.dataset.formType ?? 'audit') as FormType;
  const multiStep = formType === 'audit' && form.querySelector('[data-step="2"]');
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const summary = form.querySelector<HTMLElement>('[data-error-summary]');
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = submitBtn.textContent ?? 'Submit';
  const set = (name: string, value: string) => {
    const el = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
    if (el) el.value = value;
  };

  set('leadId', newLeadId());
  set('startedAt', String(Date.now()));
  let started = false;
  form.addEventListener('focusin', () => {
    if (started) return;
    started = true;
    track('form_start', { form_type: formType, source: form.dataset.source });
  });

  let step: 1 | 2 = 1;
  const stepEls = Array.from(form.querySelectorAll<HTMLElement>('[data-step]'));
  const progress = form.querySelector<HTMLElement>('[data-progress]');
  const showStep = (n: 1 | 2, focus = true) => {
    step = n;
    stepEls.forEach((el) => { el.hidden = Number(el.dataset.step) !== n; });
    form.querySelectorAll<HTMLElement>('[data-only-step]').forEach((el) => { el.hidden = Number(el.dataset.onlyStep) !== n; });
    if (progress) {
      progress.textContent = `Step ${n} of 2`;
      progress.parentElement?.style.setProperty('--progress', n === 1 ? '50%' : '100%');
    }
    if (focus) {
      const target = stepEls.find((el) => Number(el.dataset.step) === n)?.querySelector<HTMLElement>('legend, input, select, textarea');
      if (target?.tagName === 'LEGEND') { target.setAttribute('tabindex', '-1'); }
      target?.focus();
    }
  };
  if (multiStep) {
    showStep(1, false);
    form.querySelector('[data-next]')?.addEventListener('click', () => {
      const errs = validateStep(formType, 1, values());
      if (render(errs)) return;
      track('form_step', { form_type: formType, step: 2, source: form.dataset.source });
      showStep(2);
    });
    form.querySelector('[data-back]')?.addEventListener('click', () => showStep(1));
  }

  // Clear a field's error once the user corrects it
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.getAttribute('aria-invalid') === 'true') {
      const errs = validateStep(formType, multiStep ? step : 'all', values());
      if (!errs[t.name as keyof LeadInput]) clearField(t.name);
    }
  });

  function values(): Partial<LeadInput> {
    const fd = new FormData(form);
    const g = (k: string) => (fd.get(k) ?? '').toString();
    return {
      formType, leadId: g('leadId'), source: g('source'), website: g('website'), goal: g('goal'),
      details: g('details'), name: g('name'), email: g('email'), company: g('company'), market: g('market'),
      message: g('message'), consent: g('consent') === 'yes', fax: g('fax'), startedAt: Number(g('startedAt')),
      snapshot: g('snapshot') || undefined,
    };
  }

  function clearField(name: string) {
    const input = form.querySelector<HTMLElement>(`[name="${name}"]`);
    const err = form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
    input?.removeAttribute('aria-invalid');
    if (err) { err.textContent = ''; err.hidden = true; }
  }

  /** Renders errors; returns true when there are any. */
  function render(errs: FieldErrors): boolean {
    form.querySelectorAll<HTMLElement>('[data-error-for]').forEach((el) => clearField(el.dataset.errorFor!));
    const keys = Object.keys(errs) as (keyof LeadInput)[];
    if (summary) {
      summary.hidden = keys.length === 0;
      summary.innerHTML = keys.length
        ? `<p class="font-semibold">Please fix ${keys.length === 1 ? 'this' : `these ${keys.length}`} before continuing:</p><ul class="list-disc pl-5 mt-1">${keys
            .map((k) => `<li><a href="#${form.id}-${k}" class="underline">${errs[k]}</a></li>`).join('')}</ul>`
        : '';
    }
    keys.forEach((k) => {
      const input = form.querySelector<HTMLElement>(`[name="${k}"]`);
      const err = form.querySelector<HTMLElement>(`[data-error-for="${k}"]`);
      input?.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = errs[k]!; err.hidden = false; }
    });
    if (keys.length) form.querySelector<HTMLElement>(`[name="${keys[0]}"]`)?.focus();
    return keys.length > 0;
  }

  let inFlight = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (inFlight) return; // duplicate submit guard
    if (multiStep && step === 1) { form.querySelector<HTMLButtonElement>('[data-next]')?.click(); return; }
    const v = values();
    const errs = validateStep(formType, multiStep ? 2 : 'all', v);
    if (multiStep) {
      const e1 = validateStep(formType, 1, v);
      if (Object.keys(e1).length) { showStep(1, false); render(e1); return; }
    }
    if (render(errs)) return;

    inFlight = true;
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    submitBtn.textContent = 'Sending…';
    status.className = 'mt-4 text-sm';
    status.textContent = 'Sending your request…';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ...v, attribution: JSON.stringify(getAttribution()) }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        try { sessionStorage.setItem('rf_last_lead', JSON.stringify({ leadId: body.leadId, formType, source: v.source })); } catch { /* noop */ }
        status.className = 'mt-4 text-sm font-medium text-[var(--color-mint-ink)]';
        status.textContent = 'Received. Taking you to the confirmation page…';
        window.location.assign(`/thank-you/?type=${formType}&ref=${encodeURIComponent(body.leadId)}`);
        return;
      }
      if (res.status === 422 && body.fields) {
        if (multiStep && (body.fields.website || body.fields.goal)) showStep(1, false);
        render(body.fields);
        throw new Error('validation');
      }
      throw new Error(body.error || `HTTP ${res.status}`);
    } catch (err) {
      if ((err as Error).message !== 'validation') {
        status.className = 'mt-4 rounded-xl border border-[#b42318] bg-[#fef3f2] text-[#7a271a] p-3 text-sm';
        status.innerHTML = '<strong>We couldn’t send your request.</strong> Your answers are still here. Check your connection, then select “Try again”.';
        track('form_error', { form_type: formType, source: form.dataset.source });
      }
      inFlight = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
      submitBtn.textContent = (err as Error).message === 'validation' ? submitLabel : 'Try again';
    }
  });
}
