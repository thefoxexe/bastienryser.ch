import { gsap } from 'gsap';
import { splitChars } from '../split';
import { scramble } from './scramble';

/** États initiaux de l'intro de page (posés pendant que le rideau ou le preloader couvre l'écran). */
export function prepareIntro() {
  const charGroups = Array.from(document.querySelectorAll<HTMLElement>('[data-intro-chars]')).map((el) => splitChars(el));
  const fades = document.querySelectorAll<HTMLElement>('[data-intro-fade]');
  const portrait = document.querySelector<HTMLElement>('[data-intro-portrait]');
  const pMedia = portrait?.querySelector<HTMLElement>('[data-portrait-media]');
  const pImg = pMedia?.querySelector('img');
  const pCorners = portrait?.querySelectorAll('.portrait__corner') ?? [];

  gsap.set(charGroups.flat(), { yPercent: 120, rotateX: -80, opacity: 0 });
  gsap.set(fades, { autoAlpha: 0, y: 24 });
  if (pMedia) gsap.set(pMedia, { clipPath: 'inset(100% 0% 0% 0%)' });
  if (pImg) gsap.set(pImg, { scale: 1.4 });
  gsap.set(pCorners, { autoAlpha: 0, scale: 0.4 });

  return () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    charGroups.forEach((chars, i) => {
      tl.to(chars, { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.5, stagger: 0.05 }, 0.1 + i * 0.14);
    });
    if (pMedia) tl.to(pMedia, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.15);
    if (pImg) tl.to(pImg, { scale: 1, duration: 2.2 }, 0.3);
    tl.to(pCorners, { autoAlpha: 1, scale: 1, duration: 1, stagger: 0.1 }, 1)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.07 }, 0.6)
      .add(() => {
        document.querySelectorAll<HTMLElement>('[data-intro-fade] [data-scramble]').forEach((el) => scramble(el, 900));
      }, 0.6);
    return tl;
  };
}
