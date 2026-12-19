import { gsap } from 'gsap';
import { getLenis } from '../lenis';

/** Menu mobile plein écran. */
export function initMenu(animated: boolean) {
  const root = document.documentElement;
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  if (!menu || !toggle) return;
  const label = toggle.querySelector<HTMLElement>('[data-menu-label]')!;
  const bg = menu.querySelector<HTMLElement>('[data-menu-bg]')!;
  const items = menu.querySelectorAll<HTMLElement>('[data-menu-item]');
  const foot = menu.querySelector<HTMLElement>('[data-menu-foot]');
  let open = false;

  const tl = gsap
    .timeline({ paused: true })
    .fromTo(bg, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' })
    .fromTo(items, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 }, 0.1)
    .fromTo(foot, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.3);

  const set = (next: boolean) => {
    open = next;
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fermer' : 'Menu';
    open ? menu.removeAttribute('inert') : menu.setAttribute('inert', '');
    const lenis = getLenis();
    open ? lenis?.stop() : lenis?.start();
    if (!animated) tl.progress(open ? 1 : 0);
    else open ? tl.timeScale(1).play(0) : tl.timeScale(2).reverse();
  };

  toggle.addEventListener('click', () => set(!open));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      set(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => e.matches && open && set(false));
}
