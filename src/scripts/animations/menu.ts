import { gsap } from 'gsap';
import { splitLines } from '../split';
import { getLenis } from '../lenis';

/** Menu mobile plein écran. */
export function initMenu(animated: boolean) {
  const root = document.documentElement;
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  if (!menu || !toggle) return;
  const label = toggle.querySelector<HTMLElement>('[data-menu-label]')!;
  const bg = menu.querySelector<HTMLElement>('[data-menu-bg]')!;
  const lines = Array.from(menu.querySelectorAll<HTMLElement>('[data-menu-text]')).flatMap((t) => splitLines(t).lines);
  const foot = menu.querySelector<HTMLElement>('[data-menu-foot]');
  let open = false;

  const tl = gsap
    .timeline({ paused: true })
    .fromTo(bg, { yPercent: -100 }, { yPercent: 0, duration: 0.8, ease: 'expo.inOut' })
    .fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.05 }, 0.35)
    .fromTo(foot, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.6);

  const set = (next: boolean) => {
    open = next;
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fermer' : 'Menu';
    open ? menu.removeAttribute('inert') : menu.setAttribute('inert', '');
    const lenis = getLenis();
    open ? lenis?.stop() : lenis?.start();
    if (!animated) tl.progress(open ? 1 : 0);
    else open ? tl.timeScale(1).play(0) : tl.timeScale(1.6).reverse();
  };

  toggle.addEventListener('click', () => set(!open));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      set(false);
      toggle.focus();
    }
  });
  // Le menu disparaît si on repasse en desktop
  window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => e.matches && open && set(false));
}
