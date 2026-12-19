import { gsap } from 'gsap';
import { splitChars } from '../split';

/** Joue le preloader. La promesse se résout au moment où le rideau commence à se lever. */
export function playPreloader(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-preloader]');
  if (!root) return Promise.resolve();

  const count = root.querySelector<HTMLElement>('[data-preloader-count]')!;
  const bar = root.querySelector<HTMLElement>('[data-preloader-bar]')!;
  const name = root.querySelector<HTMLElement>('[data-preloader-name]')!;
  const chars = Array.from(name.children).flatMap((s) => splitChars(s as HTMLElement));

  gsap.set(chars, { yPercent: 110 });

  const fonts = document.fonts?.ready ?? Promise.resolve();
  const counter = { v: 0 };

  return new Promise((resolve) => {
    const tl = gsap.timeline();
    tl.to(counter, {
      v: 100,
      duration: 1.3,
      ease: 'power3.inOut',
      onUpdate: () => {
        count.textContent = String(Math.round(counter.v)).padStart(3, '0');
      },
    })
      .to(bar, { scaleX: 1, duration: 1.3, ease: 'power3.inOut' }, 0)
      .to(chars, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.045 }, 0.15)
      .add(() => {
        tl.pause();
        fonts.then(() => tl.resume());
      })
      .to(chars, { yPercent: -110, duration: 0.6, ease: 'power3.in', stagger: 0.015 }, '+=0.05')
      .to(count, { yPercent: -40, autoAlpha: 0, duration: 0.5, ease: 'power3.in' }, '<')
      .add(() => resolve(), '-=0.05')
      .to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' })
      .add(() => document.documentElement.classList.add('is-loaded'));
  });
}
