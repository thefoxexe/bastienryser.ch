import { gsap } from 'gsap';
import { splitLines } from '../split';

/** États initiaux de l'intro (posés pendant que le rideau ou le preloader couvre l'écran). */
export function prepareIntro() {
  const lineGroups = Array.from(document.querySelectorAll<HTMLElement>('[data-intro-lines]')).map(
    (el) => splitLines(el).lines,
  );
  const fades = Array.from(document.querySelectorAll<HTMLElement>('[data-intro-fade]'));
  const media = document.querySelector<HTMLElement>('[data-intro-media] [data-media-box]');
  const img = media?.querySelector('img');

  gsap.set(lineGroups.flat(), { yPercent: 105 });
  if (fades.length) gsap.set(fades, { autoAlpha: 0, y: 16 });
  if (media) gsap.set(media, { clipPath: 'inset(100% 0% 0% 0%)' });
  if (img) gsap.set(img, { scale: 1.15 });

  return () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    lineGroups.forEach((lines, i) => {
      tl.to(lines, { yPercent: 0, duration: 1.4, stagger: 0.08 }, 0.05 + i * 0.09);
    });
    if (media) tl.to(media, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0);
    if (img) tl.to(img, { scale: 1, duration: 2.2 }, 0.2);
    if (fades.length) tl.to(fades, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.06 }, 0.5);
    return tl;
  };
}
