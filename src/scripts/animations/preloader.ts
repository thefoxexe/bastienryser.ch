import { gsap } from 'gsap';

/** Préchargement (première visite) : compteur, trait, puis le rideau se lève. */
export function playPreloader(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-preloader]');
  if (!root) return Promise.resolve();
  const count = root.querySelector<HTMLElement>('[data-preloader-count]')!;
  const bar = root.querySelector<HTMLElement>('[data-preloader-bar]')!;
  const name = root.querySelector<HTMLElement>('[data-preloader-name]')!;
  const fonts = document.fonts?.ready ?? Promise.resolve();
  const c = { v: 0 };

  return new Promise((resolve) => {
    const tl = gsap.timeline();
    tl.from(name, { autoAlpha: 0, y: 10, duration: 0.6, ease: 'expo.out' })
      .to(c, { v: 100, duration: 1.2, ease: 'power2.inOut', onUpdate: () => (count.textContent = String(Math.round(c.v))) }, 0)
      .to(bar, { scaleX: 1, duration: 1.2, ease: 'power2.inOut' }, 0)
      .add(() => {
        tl.pause();
        fonts.then(() => tl.resume());
      })
      .to([name, count, bar.parentElement], { autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, '+=0.1')
      .add(() => resolve())
      .to(root, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.1')
      .add(() => document.documentElement.classList.add('is-loaded'));
  });
}
