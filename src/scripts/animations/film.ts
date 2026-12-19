import { gsap } from 'gsap';

/** Vidéo drone : d'une carte au plein écran, épinglée pendant le scroll. */
export function filmExpand(isDesktop: boolean) {
  const film = document.querySelector<HTMLElement>('[data-film]');
  if (!film) return;
  const frame = film.querySelector<HTMLElement>('[data-film-frame]')!;
  const video = frame.querySelector('video');
  const overlay = film.querySelector<HTMLElement>('[data-film-overlay]')!;

  const start = isDesktop ? 'inset(22% 31% 22% 31%)' : 'inset(26% 8% 26% 8%)';

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: frame,
      start: 'top top',
      end: '+=120%',
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
    },
  });

  tl.fromTo(frame, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(video, { scale: 1.35 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(overlay, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 0.65);
}
