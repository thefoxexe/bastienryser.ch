import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function stepItems(step: HTMLElement) {
  return step.querySelectorAll<HTMLElement>('[data-pstep-item]');
}

/** Compteur à rouleaux : chaque chiffre est une colonne 0-9 translatée. */
function makeYearCounter(root: HTMLElement) {
  const cols = Array.from(root.querySelectorAll<HTMLElement>('[data-digit] .digit__col'));
  return (year: number, instant = false) => {
    String(year)
      .split('')
      .forEach((d, i) => {
        const col = cols[i];
        if (!col) return;
        gsap.to(col, {
          yPercent: -10 * Number(d),
          duration: instant ? 0 : 1.1,
          ease: 'expo.out',
          overwrite: true,
        });
      });
  };
}

/** Desktop : timeline épinglée, défilement horizontal, ligne dessinée au scroll. */
export function parcoursDesktop() {
  const section = document.querySelector<HTMLElement>('[data-parcours]');
  if (!section) return;
  section.classList.add('is-horizontal');

  const pin = section.querySelector<HTMLElement>('[data-parcours-pin]')!;
  const track = section.querySelector<HTMLElement>('[data-parcours-track]')!;
  const line = section.querySelector<SVGLineElement>('[data-parcours-line]')!;
  const axis = section.querySelector<HTMLElement>('[data-parcours-axis]')!;
  const svg = section.querySelector<SVGSVGElement>('[data-parcours-svg]')!;
  const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-pstep]'));
  const indexEl = section.querySelector<HTMLElement>('[data-parcours-index]')!;
  const bgYear = section.querySelector<HTMLElement>('[data-parcours-bgyear]');
  const setYear = makeYearCounter(section.querySelector<HTMLElement>('[data-parcours-year]')!);
  setYear(Number(steps[0].dataset.year), true);

  const reveals = steps.map((s) => {
    const items = stepItems(s);
    gsap.set(items, { autoAlpha: 0, y: 28 });
    return gsap
      .timeline({ paused: true })
      .to(items, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 });
  });

  // Position de chaque point sur l'axe, en fraction de la longueur de la ligne
  let thresholds: number[] = [];
  const measure = () => {
    const first = steps[0].offsetLeft;
    const last = steps[steps.length - 1].offsetLeft;
    thresholds = steps.map((s) => (s.offsetLeft - first) / Math.max(1, last - first));
    const len = Math.max(1, last - first);
    axis.style.left = `${first}px`;
    axis.style.width = `${len}px`;
    // viewBox en pixels réels : pas de déformation du trait ni des pointillés
    svg.setAttribute('viewBox', `0 0 ${len} 3`);
    svg.querySelectorAll('line').forEach((l) => l.setAttribute('x2', String(len)));
  };
  measure();

  let active = -1;
  const setActive = (p: number) => {
    let idx = 0;
    thresholds.forEach((t, i) => {
      if (p >= t - 0.001) idx = i;
    });
    steps.forEach((s, i) => {
      const on = i <= idx;
      if (on !== s.classList.contains('is-active')) {
        s.classList.toggle('is-active', on);
        on ? reveals[i].play() : reveals[i].reverse();
      }
    });
    if (idx !== active) {
      active = idx;
      indexEl.textContent = String(idx + 1).padStart(2, '0');
      setYear(Number(steps[idx].dataset.year));
      if (bgYear) {
        gsap.fromTo(bgYear, { yPercent: -40, opacity: 0 }, { yPercent: -50, opacity: 1, duration: 0.9, ease: 'expo.out', overwrite: true });
        bgYear.textContent = steps[idx].dataset.year ?? '';
      }
    }
  };

  const distance = () => track.scrollWidth - window.innerWidth;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${distance() * 1.15}`,
      pin: true,
      scrub: 0.8,
      invalidateOnRefresh: true,
      onRefresh: measure,
      onUpdate: (self) => setActive(self.progress),
    },
  });
  tl.to(track, { x: () => -distance() }, 0).fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0 }, 0);

  // Première étape visible dès l'épinglage
  ScrollTrigger.create({
    trigger: pin,
    start: 'top 60%',
    onEnter: () => setActive(0),
  });

  return () => {
    section.classList.remove('is-horizontal');
    axis.style.removeProperty('left');
    axis.style.removeProperty('width');
    steps.forEach((s) => s.classList.remove('is-active'));
  };
}

/** Mobile : timeline verticale, ligne qui se dessine, étapes révélées une à une. */
export function parcoursMobile() {
  const section = document.querySelector<HTMLElement>('[data-parcours]');
  if (!section) return;
  const track = section.querySelector<HTMLElement>('[data-parcours-track]')!;
  const vline = section.querySelector<HTMLElement>('[data-parcours-vline]')!;
  const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-pstep]'));

  gsap.fromTo(
    vline,
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: track, start: 'top 70%', end: 'bottom 70%', scrub: 0.6 },
    },
  );

  steps.forEach((s) => {
    const items = stepItems(s);
    gsap.set(items, { autoAlpha: 0, y: 24 });
    ScrollTrigger.create({
      trigger: s,
      start: 'top 70%',
      onEnter: () => {
        s.classList.add('is-active');
        gsap.to(items, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, overwrite: true });
      },
      onLeaveBack: () => s.classList.remove('is-active'),
    });
  });
}
