import { gsap } from 'gsap';

/** Effets de défilement « scrub » : mots qui s'allument, photo qui dézoome, vidéo qui grandit. */
export function scrollFx() {
  // Les mots s'allument un à un au fil du défilement
  document.querySelectorAll<HTMLElement>('[data-scrub-words]').forEach((el) => {
    const text = (el.textContent ?? '').trim();
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const words = text.split(/\s+/).map((w, i, all) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w + (i < all.length - 1 ? ' ' : '');
      el.appendChild(s);
      return s;
    });
    el.appendChild(sr);
    el.classList.add('is-split');
    gsap.to(words, {
      opacity: 1,
      stagger: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 45%', scrub: true },
    });
  });

  // Photo plein cadre : léger dézoom
  document.querySelectorAll<HTMLElement>('[data-zoom]').forEach((img) => {
    const box = img.closest('section') ?? img;
    gsap.fromTo(img, { scale: 1.28 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });

  // Vidéo qui grandit en entrant
  document.querySelectorAll<HTMLElement>('[data-grow]').forEach((el) => {
    gsap.fromTo(
      el,
      { scale: 0.82, borderRadius: '2.5rem', opacity: 0.4 },
      { scale: 1, borderRadius: '0.75rem', opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center 60%', scrub: true } },
    );
  });
}
