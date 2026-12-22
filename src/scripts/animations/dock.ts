import { gsap } from 'gsap';

/**
 * Dock façon Mac : agrandissement selon la distance à la souris,
 * entrée par le bas quand on arrive dessus, rebond au clic.
 */
export function docks(motion: boolean) {
  document.querySelectorAll<HTMLElement>('[data-dock]').forEach((dock) => {
    const items = [...dock.querySelectorAll<HTMLElement>('[data-dock-item]')];
    const fine = matchMedia('(pointer: fine) and (min-width: 768px)').matches;

    if (fine && motion) {
      // Comme sur macOS : chaque icône grossit selon sa distance au pointeur, en douceur
      const MAX = 0.9;
      const RANGE = 170;
      const cur = items.map(() => 1);
      const centers = () => items.map((it) => {
        const r = it.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      let mx: number | null = null;
      let raf = 0;
      let base: number[] = [];
      const tick = () => {
        let moving = false;
        items.forEach((it, i) => {
          const d = mx === null ? Infinity : Math.abs(mx - base[i]);
          const target = d < RANGE ? 1 + MAX * Math.cos((d / RANGE) * (Math.PI / 2)) ** 2 : 1;
          cur[i] += (target - cur[i]) * 0.22;
          if (Math.abs(target - cur[i]) > 0.002) moving = true;
          else cur[i] = target;
          it.style.setProperty('--s', cur[i].toFixed(3));
        });
        raf = moving ? requestAnimationFrame(tick) : 0;
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };
      dock.addEventListener('pointerenter', () => {
        // positions au repos, pour que l'agrandissement ne fasse pas « fuir » les icônes
        if (cur.every((c) => c === 1)) base = centers();
      });
      dock.addEventListener('pointermove', (e) => {
        if (!base.length) base = centers();
        mx = e.clientX;
        kick();
      });
      dock.addEventListener('pointerleave', () => {
        mx = null;
        kick();
      });
      addEventListener('resize', () => (base = []));
    }

    // Rebond, comme une app qu'on ouvre ; sur téléphone, le nom s'affiche au toucher
    items.forEach((it) => {
      const bounce = () => {
        it.classList.remove('is-bounce');
        void it.offsetWidth;
        if (motion) it.classList.add('is-bounce');
        it.classList.add('is-on');
        items.forEach((o) => o.classList.toggle('is-tap', o === it));
      };
      it.addEventListener('click', bounce);
      it.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          bounce();
        }
      });
    });

    // Entrée : le dock monte, puis les icônes arrivent l'une après l'autre
    if (motion) {
      const icons = items.map((i) => i.querySelector('.dock__icon'));
      gsap.set(dock, { y: 80, opacity: 0 });
      gsap.set(icons, { y: 40, opacity: 0, scale: 0.6 });
      gsap
        .timeline({ scrollTrigger: { trigger: dock, start: 'top 92%', once: true } })
        .to(dock, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity' })
        .to(icons, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.05, clearProps: 'transform,opacity' }, '-=0.55');
    }
  });
}
