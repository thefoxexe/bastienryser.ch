import { ScrollTrigger } from 'gsap/ScrollTrigger';

const GLYPHS = '#/<>_-+=*%01ABCDEFXYZ';

/** Effet « décodage » : les caractères défilent avant de se fixer. */
export function scramble(el: HTMLElement, duration = 700) {
  const final = el.dataset.scrambleText ?? el.textContent ?? '';
  el.dataset.scrambleText = final;
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / duration);
    const fixed = Math.floor(p * final.length);
    let out = '';
    for (let i = 0; i < final.length; i++) {
      const c = final[i];
      out += i < fixed || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = final;
  };
  requestAnimationFrame(step);
}

export function scrambles() {
  // Survol : [data-scramble] et ses parents interactifs
  document.querySelectorAll<HTMLElement>('[data-scramble]').forEach((el) => {
    const host = el.closest<HTMLElement>('a, button') ?? el;
    host.addEventListener('pointerenter', () => scramble(el, 500));
  });
  // Entrée dans l'écran
  document.querySelectorAll<HTMLElement>('[data-scramble-in]').forEach((el) => {
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => scramble(el, 900) });
  });
}
