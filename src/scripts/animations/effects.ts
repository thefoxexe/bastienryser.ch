import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Cartes empilées (sticky) : la carte recouverte recule et s'assombrit. */
export function stackCards() {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-stack-card]'));
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) return;
    const inner = card.querySelector<HTMLElement>('[data-stack-inner]')!;
    const shade = card.querySelector<HTMLElement>('[data-stack-shade]');
    const st = { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true };
    gsap.to(inner, { scale: 0.94, ease: 'none', scrollTrigger: st });
    if (shade) gsap.to(shade, { opacity: 0.6, ease: 'none', scrollTrigger: st });
  });
}

/** Hero : le nom glisse légèrement, le portrait monte un peu plus vite. */
export function heroScroll() {
  const hero = document.querySelector<HTMLElement>('[data-hero], [data-phero]');
  if (!hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  const title = hero.querySelector('h1');
  if (title) gsap.to(title, { yPercent: 18, ease: 'none', scrollTrigger: st });
  const media = hero.querySelector('[data-intro-media]');
  if (media) gsap.to(media, { yPercent: -12, ease: 'none', scrollTrigger: st });
}

/** Vidéo : d'un cadre au plein écran, épinglée pendant le scroll. */
export function filmExpand(isDesktop: boolean) {
  document.querySelectorAll<HTMLElement>('[data-film]').forEach((film) => {
    const frame = film.querySelector<HTMLElement>('[data-film-frame]')!;
    const video = frame.querySelector('video');
    const overlay = film.querySelector<HTMLElement>('[data-film-overlay]');
    const start = isDesktop ? 'inset(18% 30% 18% 30%)' : 'inset(25% 6% 25% 6%)';
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: frame, start: 'top top', end: '+=110%', pin: true, scrub: true, anticipatePin: 1 },
    });
    tl.fromTo(frame, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 0);
    if (video) tl.fromTo(video, { scale: 1.2 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0);
    if (overlay) tl.fromTo(overlay, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.7);
  });
}

/** Header masqué en descendant, réaffiché en remontant. */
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
