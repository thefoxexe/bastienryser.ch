import { gsap } from 'gsap';
import { splitChars } from '../split';

/** Prépare les états initiaux du hero (appelé tant que le preloader couvre l'écran). */
export function prepareHero() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return null;

  const lines = Array.from(hero.querySelectorAll<HTMLElement>('[data-split-chars]'));
  const chars = lines.map((l) => splitChars(l));
  const portrait = hero.querySelector<HTMLElement>('[data-hero-portrait] .hero__portrait-inner');
  const img = portrait?.querySelector('img');
  const fades = hero.querySelectorAll<HTMLElement>('[data-hero-fade]');
  const gridLines = hero.querySelectorAll<HTMLElement>('[data-grid-lines] span');

  gsap.set(chars.flat(), { yPercent: 115 });
  gsap.set(portrait, { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set(img ?? [], { scale: 1.35 });
  gsap.set(fades, { autoAlpha: 0, y: 16 });
  gsap.set(gridLines, { scaleY: 0 });

  return () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(gridLines, { scaleY: 1, duration: 1.6, ease: 'expo.inOut', stagger: 0.04 }, 0)
      .to(chars[0], { yPercent: 0, duration: 1.4, stagger: 0.045 }, 0.15)
      .to(chars[1] ?? [], { yPercent: 0, duration: 1.4, stagger: 0.045 }, 0.3)
      .to(portrait, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.2)
      .to(img ?? [], { scale: 1, duration: 2, ease: 'expo.out' }, 0.35)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.06 }, 0.7);
    return tl;
  };
}

/** Parallaxe du hero au scroll */
export function heroScroll() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(hero.querySelector('.hero__line--1'), { xPercent: -6, ease: 'none', scrollTrigger: st });
  gsap.to(hero.querySelector('.hero__line--2'), { xPercent: 6, ease: 'none', scrollTrigger: st });
  gsap.to(hero.querySelector('[data-hero-portrait]'), { yPercent: -18, ease: 'none', scrollTrigger: st });
  gsap.to(hero.querySelector('[data-hero-portrait] img'), { yPercent: -10, ease: 'none', scrollTrigger: st });
}
