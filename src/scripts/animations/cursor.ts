import { gsap } from 'gsap';

const HOVER = 'a, button, [data-cursor]';

export function initCursor() {
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="cursor__ring"></span><span class="cursor__dot"></span><span class="cursor__label mono"></span>';
  document.body.appendChild(el);
  document.documentElement.classList.add('has-cursor');

  const ring = el.querySelector<HTMLElement>('.cursor__ring')!;
  const dot = el.querySelector<HTMLElement>('.cursor__dot')!;
  const label = el.querySelector<HTMLElement>('.cursor__label')!;

  gsap.set([ring, dot, label], { xPercent: -50, yPercent: -50, x: -100, y: -100 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
  const lx = gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3' });
  const ly = gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });

  let visible = false;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!visible) {
        visible = true;
        gsap.to(el, { autoAlpha: 1, duration: 0.3 });
      }
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); lx(e.clientX); ly(e.clientY);
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    visible = false;
    gsap.to(el, { autoAlpha: 0, duration: 0.3 });
  });

  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest<HTMLElement>(HOVER);
    if (!t) return;
    const text = t.dataset.cursor ?? '';
    el.classList.add('is-hover');
    el.classList.toggle('has-label', text.length > 0);
    label.textContent = text;
  });
  document.addEventListener('pointerout', (e) => {
    const t = (e.target as Element).closest(HOVER);
    const to = (e.relatedTarget as Element | null)?.closest(HOVER);
    if (t && t !== to) el.classList.remove('is-hover', 'has-label');
  });
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));
}
