import { gsap } from 'gsap';
import { splitLines } from '../split';

/** États initiaux de l'intro de page, posés avant le premier affichage. */
export function prepareIntro() {
  const lineGroups = Array.from(document.querySelectorAll<HTMLElement>('[data-intro-lines]')).map(
    (el) => splitLines(el).lines,
  );
  const fades = Array.from(document.querySelectorAll<HTMLElement>('[data-intro-fade]'));
  gsap.set(lineGroups.flat(), { yPercent: 105 });
  if (fades.length) gsap.set(fades, { autoAlpha: 0, y: 10 });

  return () => {
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    lineGroups.forEach((lines, i) => tl.to(lines, { yPercent: 0, duration: 1.1, stagger: 0.07 }, 0.05 + i * 0.08));
    if (fades.length) tl.to(fades, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06 }, 0.3);
    return tl;
  };
}
