import { gsap } from 'gsap';
import { splitChars } from '../split';
import { getLenis } from '../lenis';

/** Menu plein écran : rideau orange, liens qui montent lettre par lettre. */
export function initMenu(animated: boolean) {
  const root = document.documentElement;
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  if (!menu || !toggle) return;
  const label = toggle.querySelector<HTMLElement>('[data-menu-label]')!;
  const bg = menu.querySelector<HTMLElement>('[data-menu-bg]')!;
  const texts = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-text]'));
  const chars = texts.map((t) => splitChars(t));
  const idx = menu.querySelectorAll<HTMLElement>('.menu__idx');

  const side = menu.querySelectorAll<HTMLElement>('[data-menu-side] > *');

  let open = false;
  let tl: gsap.core.Timeline | null = null;

  const build = () => {
    const t = gsap.timeline({ paused: true });
    t.set(menu, { visibility: 'visible' })
      .fromTo(bg, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' })
      .fromTo(
        chars.flat(),
        { yPercent: 110, rotate: 6 },
        { yPercent: 0, rotate: 0, duration: 1, ease: 'expo.out', stagger: 0.012 },
        0.45,
      )
      .fromTo(idx, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, stagger: 0.05 }, 0.6)
      .fromTo(side, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07 }, 0.7);
    return t;
  };

  const set = (next: boolean) => {
    open = next;
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fermer' : 'Menu';
    if (open) menu.removeAttribute('inert');
    else menu.setAttribute('inert', '');
    const lenis = getLenis();
    open ? lenis?.stop() : lenis?.start();

    if (!animated) {
      gsap.set(bg, { clipPath: open ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' });
      if (open) menu.querySelector<HTMLElement>('a')?.focus();
      return;
    }
    tl ??= build();
    if (open) {
      tl.timeScale(1).play(0);
      setTimeout(() => menu.querySelector<HTMLElement>('[aria-current="page"], a')?.focus({ preventScroll: true }), 500);
    } else {
      tl.timeScale(1.8).reverse();
    }
  };

  toggle.addEventListener('click', () => set(!open));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      set(false);
      toggle.focus();
    }
  });
  // Fermer avant une navigation interne gérée par le rideau
  return () => open && set(false);
}
