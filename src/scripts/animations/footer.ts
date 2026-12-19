import { gsap } from 'gsap';
import { splitChars } from '../split';

/** Footer : le nom géant se révèle lettre par lettre en suivant le scroll. */
export function footerReveal() {
  const name = document.querySelector<HTMLElement>('[data-footer-name]');
  if (!name) return;
  const lines = Array.from(name.querySelectorAll<HTMLElement>('[data-footer-line]'));
  const chars = lines.flatMap((l) => splitChars(l));

  gsap.fromTo(
    chars,
    { yPercent: 105 },
    {
      yPercent: 0,
      ease: 'power3.out',
      stagger: 0.04,
      scrollTrigger: {
        trigger: name,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.8,
      },
    },
  );
}
