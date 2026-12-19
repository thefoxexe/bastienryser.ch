import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Cartes empilées (sticky) : la carte recouverte recule légèrement. */
export function stackCards() {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-stack-card]'));
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) return;
    const inner = card.querySelector<HTMLElement>('[data-stack-inner]')!;
    const shade = card.querySelector<HTMLElement>('[data-stack-shade]');
    const st = { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true };
    gsap.to(inner, { scale: 0.95, ease: 'none', scrollTrigger: st });
    if (shade) gsap.to(shade, { opacity: 0.08, ease: 'none', scrollTrigger: st });
  });
}

/** Vidéo : d'un cadre au plein écran, épinglée pendant le scroll. */
export function filmExpand(isDesktop: boolean) {
  document.querySelectorAll<HTMLElement>('[data-film]').forEach((film) => {
    const frame = film.querySelector<HTMLElement>('[data-film-frame]')!;
    const video = frame.querySelector('video');
    const overlay = film.querySelector<HTMLElement>('[data-film-overlay]');
    const start = isDesktop ? 'inset(16% 26% 16% 26%)' : 'inset(24% 5% 24% 5%)';
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: frame, start: 'top top', end: '+=100%', pin: true, scrub: true, anticipatePin: 1 },
    });
    tl.fromTo(frame, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 0);
    if (video) tl.fromTo(video, { scale: 1.15 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0);
    if (overlay) tl.fromTo(overlay, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.7);
  });
}

/** Profil en travers : les traits se dessinent, puis les cotes et annotations apparaissent. */
export function crossSection() {
  document.querySelectorAll<HTMLElement>('[data-xs]').forEach((fig) => {
    const lines = Array.from(fig.querySelectorAll<SVGPathElement>('[data-xs-line]'));
    const notes = fig.querySelectorAll('[data-xs-note]');
    const fill = fig.querySelector('[data-xs-fill]');
    lines.forEach((l) => {
      l.setAttribute('pathLength', '1');
      l.style.strokeDasharray = '1';
      l.style.strokeDashoffset = '1';
    });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: fig, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
    });
    tl.to(lines, { strokeDashoffset: 0, duration: 1, stagger: 0.25 }, 0)
      .fromTo(fill, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.9)
      .fromTo(notes, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.08 }, 1);
  });
}

/** Barre de lecture fine sous l'en-tête. */
export function readingProgress() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  gsap.to(bar, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
  });
}

/** En-tête masqué en descendant, réaffiché en remontant. */
export function headerAutoHide() {
  const root = document.documentElement;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => root.classList.toggle('header-hidden', self.direction === 1 && self.scroll() > 200),
  });
}

/** Copier l'e-mail. */
export function utilities() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.querySelector<HTMLElement>('[data-copy-label]');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy!);
        if (label) {
          const old = label.textContent;
          label.textContent = 'Copié';
          setTimeout(() => (label.textContent = old), 1800);
        }
      } catch {}
    });
  });
}
