import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Ouverture : le nom s'écarte, la photo du Valais s'ouvre en plein écran. */
export function heroOpen(small: boolean) {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const pin = hero.querySelector<HTMLElement>('.hero__pin')!;
  const media = hero.querySelector<HTMLElement>('[data-hero-media]')!;
  const img = media.querySelector<HTMLElement>('img');
  const over = hero.querySelector<HTMLElement>('[data-hero-over]');
  const a = hero.querySelector<HTMLElement>('[data-hero-a]');
  const b = hero.querySelector<HTMLElement>('[data-hero-b]');
  const metas = hero.querySelectorAll<HTMLElement>('[data-hero-meta]');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: pin, start: 'top top', end: '+=140%', pin: true, scrub: 0.6, anticipatePin: 1 },
  });
  tl.fromTo(
    media,
    { clipPath: small ? 'inset(34% 18% 34% 18% round 1rem)' : 'inset(30% 36% 30% 36% round 1.25rem)' },
    { clipPath: 'inset(0% 0% 0% 0% round 0rem)', duration: 1, ease: 'power2.inOut' },
    0,
  );
  if (img) tl.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0);
  if (a) tl.to(a, { xPercent: -60, opacity: 0, duration: 0.7, ease: 'power2.in' }, 0.05);
  if (b) tl.to(b, { xPercent: 60, opacity: 0, duration: 0.7, ease: 'power2.in' }, 0.05);
  tl.to(metas, { opacity: 0, duration: 0.2 }, 0);
  if (over) tl.fromTo(over, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.75);
  tl.to({}, { duration: 0.25 }); // petit temps d'arrêt sur la photo
}

/** Bandeau : deux lignes qui glissent en sens inverse avec le défilement. */
export function bandSlide() {
  document.querySelectorAll<HTMLElement>('[data-band]').forEach((row) => {
    const dir = Number(row.dataset.band) || 1;
    gsap.fromTo(
      row,
      { xPercent: dir > 0 ? -25 : 0 },
      {
        xPercent: dir > 0 ? 0 : -25,
        ease: 'none',
        scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.4 },
      },
    );
  });
}

/** Parcours : sur ordinateur, les cartes défilent à l'horizontale ; sinon, elles arrivent une à une. */
export function pathScroll(horizontal: boolean) {
  const section = document.querySelector<HTMLElement>('[data-path]');
  if (!section) return;
  const track = section.querySelector<HTMLElement>('[data-path-track]')!;
  const bar = section.querySelector<HTMLElement>('[data-path-bar]');
  const cards = Array.from(section.querySelectorAll<HTMLElement>('[data-pcard]'));

  if (!horizontal) {
    cards.forEach((c) =>
      gsap.from(c, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%', once: true } }),
    );
    if (bar) gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: track, start: 'top 70%', end: 'bottom 70%', scrub: true } });
    return;
  }

  section.classList.add('is-h');
  const pin = section.querySelector<HTMLElement>('[data-path-pin]')!;
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const move = gsap.to(track, {
    x: () => -dist(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => '+=' + dist(),
      pin: true,
      scrub: 0.8,
      invalidateOnRefresh: true,
      anticipatePin: 1,
    },
  });
  if (bar) gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), scrub: true } });

  // Chaque carte : légère rotation en entrant, l'année glisse plus lentement (parallaxe)
  cards.forEach((c) => {
    const year = c.querySelector<HTMLElement>('[data-pcard-year]');
    gsap.fromTo(
      c,
      { rotate: 3, y: 40, opacity: 0.35 },
      {
        rotate: 0,
        y: 0,
        opacity: 1,
        ease: 'power2.out',
        scrollTrigger: { trigger: c, containerAnimation: move, start: 'left 100%', end: 'left 60%', scrub: true },
      },
    );
    if (year)
      gsap.fromTo(
        year,
        { xPercent: 30 },
        { xPercent: -10, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } },
      );
  });

  return () => section.classList.remove('is-h');
}
