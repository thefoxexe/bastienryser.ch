import { gsap } from 'gsap';

/**
 * Effets « façon Apple » :
 * - les images qui se dévoilent et dézooment en entrant.
 */
export function unveil() {
  document.querySelectorAll<HTMLElement>('[data-unveil]').forEach((el) => {
    const media = el.querySelector('img, video');
    gsap.fromTo(
      el,
      { clipPath: 'inset(14% 12% 14% 12% round 2rem)' },
      { clipPath: 'inset(0% 0% 0% 0% round 1.25rem)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'center 55%', scrub: true } },
    );
    if (media) gsap.fromTo(media, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom 40%', scrub: true } });
  });
}
