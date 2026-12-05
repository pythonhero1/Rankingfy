/**
 * Site-wide progressive interaction layer. Everything here is decorative: content is visible and
 * usable without it, and reduced-motion users get static layouts (no tilt, parallax or reveal motion).
 *
 *  [data-reveal]        fades/slides in once when scrolled into view (optional style="--d:n" stagger)
 *  [data-spot]          cursor-following light (sets --mx/--my; pair with .spot)
 *  [data-tilt]          gentle 3D tilt toward the pointer (fine pointers only)
 *  [data-parallax] ... [data-depth="n"]   pointer parallax layers inside a scene
 *  [data-site-header]   gets data-scrolled once the page moves
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Reveal
const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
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

// Header state
const header = document.querySelector<HTMLElement>('[data-site-header]');
if (header) {
  const onScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}
