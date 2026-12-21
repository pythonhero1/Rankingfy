/**
 * Site-wide progressive interaction layer. Everything here is decorative: content is visible and
 * usable without it, and reduced-motion users get static layouts (no tilt, parallax or reveal motion).
 *
 *  [data-reveal]        fades/slides in once when scrolled into view (optional style="--d:n" stagger)
 *  [data-spot]          cursor-following light (sets --mx/--my; pair with .spot)
 *  [data-tilt]          gentle 3D tilt toward the pointer (fine pointers only)
 *  [data-parallax] ... [data-depth="n"]   pointer parallax layers inside a scene
 *  [data-site-header]   gets data-scrolled once the page moves
 *
 *  Motion layer v2 (applied automatically, no markup needed):
 *  - section h2s below the fold reveal word by word (.split-words)
 *  - section content below the fold rises in with a stagger (.fx-rise)
 *  - bordered panels and cards lift, glow and follow the cursor (.fx-card / .fx-light)
 *  - primary and ghost buttons are gently magnetic
 *  - a soft cursor aura and an interactive hero grid ([data-hero-fx])
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const vh = window.innerHeight;
const belowFold = (el: Element) => el.getBoundingClientRect().top > vh * 0.92;
const main = document.getElementById('main');

// Auto word reveal for section headings (text-only h2s below the fold)
if (main && !reduced) {
  main.querySelectorAll<HTMLElement>('section h2, [data-auto-words]').forEach((h) => {
    if (h.closest('[data-reveal], .fx-skip, nav, summary') || h.classList.contains('visually-hidden') || !belowFold(h)) return;
    if (![...h.childNodes].every((n) => n.nodeType === Node.TEXT_NODE)) return;
    const words = (h.textContent ?? '').trim().split(/\s+/);
    if (words.length < 2 || words.length > 14) return;
    h.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'w'; span.style.setProperty('--i', String(i)); span.textContent = w;
      h.append(span, i < words.length - 1 ? ' ' : '');
    });
    h.classList.add('split-words');
  });

  // Auto staggered rise: the blocks inside each section, and the items of card/list grids
  const seen = new Set<Element>();
  const mark = (el: Element, d: number) => {
    if (seen.has(el) || el.closest('[data-reveal], .fx-rise, .split-words') || el.querySelector('[data-reveal]')) return;
    if (!belowFold(el) || (el as HTMLElement).offsetHeight === 0) return;
    seen.add(el); el.classList.add('fx-rise'); (el as HTMLElement).style.setProperty('--d', String(d));
  };
  main.querySelectorAll('section').forEach((sec) => {
    if (sec.closest('.fx-skip')) return;
    sec.querySelectorAll(':scope ul[class*="grid"], :scope ol[class*="grid"], :scope div[class*="grid-cols"]').forEach((grid) => {
      if (grid.closest('nav, form, .fx-skip')) return;
      Array.from(grid.children).slice(0, 12).forEach((li, i) => mark(li, i % 6));
    });
    sec.querySelectorAll(':scope > .wrap > *').forEach((el, i) => {
      if (el.matches('h1, h2, nav, form, [data-pnav]') || el.querySelector('form, h1')) return;
      if (el.querySelector('.fx-rise')) return;
      mark(el, Math.min(i, 3));
    });
  });
}

// Reveal
const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal], .fx-rise, .split-words'));
if (reduced || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  revealEls.forEach((el) => io.observe(el));
  // Safety net: anything still hidden after load + 4s (e.g. printed or captured pages) is revealed.
  window.addEventListener('load', () => setTimeout(() => revealEls.forEach((el) => el.classList.add('is-in')), 4000));
}

// In-page jumps must land on final positions: reveal everything instantly before the browser scrolls
// (rise-in offsets would otherwise shift the target after the jump).
const settleReveals = () => {
  document.documentElement.classList.add('fx-instant');
  revealEls.forEach((el) => el.classList.add('is-in'));
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('fx-instant')));
};
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
  if (a && a.getAttribute('href')!.length > 1) settleReveals();
}, true);
if (location.hash.length > 1) {
  settleReveals();
  const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (t) requestAnimationFrame(() => t.scrollIntoView());
}

// Spotlight
document.querySelectorAll<HTMLElement>('[data-spot]').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

if (!reduced && finePointer) {
  // Tilt
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 5;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add('is-tilting');
      el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });

  // Pointer parallax
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((scene) => {
    const layers = Array.from(scene.querySelectorAll<HTMLElement>('[data-depth]'));
    let raf = 0;
    scene.addEventListener('pointermove', (e) => {
      const r = scene.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => layers.forEach((l) => {
        const d = Number(l.dataset.depth) || 1;
        l.style.translate = `${(x * d * 14).toFixed(1)}px ${(y * d * 14).toFixed(1)}px`;
      }));
    });
    scene.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.translate = '0 0'; }));
  });
}

// Interactive surfaces: bordered panels and cards in the main content
if (main) {
  const candidates = main.querySelectorAll<HTMLElement>('.card, [class*="rounded-["][class*="border"], [class*="rounded-3xl"][class*="border"], [class*="rounded-2xl"][class*="border"]');
  candidates.forEach((el) => {
    if (el.closest('nav, form, header, footer, [data-toc], [data-toc-mobile], .fx-skip') || el.matches('input, select, textarea, button, details, summary')) return;
    if (el.hasAttribute('data-tilt') || el.hasAttribute('data-spot') || el.closest('[data-tilt]') || el.querySelector('.fx-card')) return;
    if (el.offsetWidth < 180 || el.offsetHeight < 90) return;
    el.classList.add('fx-card');
    if (getComputedStyle(el).backgroundImage === 'none' && !reduced && finePointer) {
      el.classList.add('fx-light');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    }
  });
}

if (!reduced && finePointer) {
  // Magnetic buttons
  document.querySelectorAll<HTMLElement>('.btn-primary, .btn-ghost').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
      const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
      b.style.translate = `${(x * 6).toFixed(1)}px ${(y * 4).toFixed(1)}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });

  // Cursor aura (eased follow)
  const aura = document.createElement('div');
  aura.className = 'cursor-aura'; aura.setAttribute('aria-hidden', 'true');
  document.body.prepend(aura);
  let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
  const step = () => {
    cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
    aura.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5) requestAnimationFrame(step); else running = false;
  };
  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!aura.classList.contains('is-on')) { cx = tx; cy = ty; aura.classList.add('is-on'); }
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => aura.classList.remove('is-on'));

  // Interactive hero grid
  document.querySelectorAll<HTMLElement>('[data-hero-fx]').forEach((hero) => {
    const fx = hero.querySelector<HTMLElement>('.hero-fx');
    if (!fx) return;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      fx.style.setProperty('--mx', `${e.clientX - r.left}px`);
      fx.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

// Header state
const header = document.querySelector<HTMLElement>('[data-site-header]');
if (header) {
  const onScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}
