import { gsap } from 'gsap';

/**
 * Effets « façon Apple » :
 * - trois phrases épinglées qui se succèdent, l'année qui défile ;
 * - la vidéo qui passe d'un cadre au plein écran ;
 * - les images qui se dévoilent et dézooment en entrant.
 */
export function sayPinned() {
  const sec = document.querySelector<HTMLElement>('[data-say]');
  if (!sec) return;
  document.documentElement.classList.add('has-say');
  const items = [...sec.querySelectorAll<HTMLElement>('[data-say-item]')];
  const dots = [...sec.querySelectorAll<HTMLElement>('[data-say-dot]')];
  const nums = items.map((it) => it.querySelector<HTMLElement>('[data-say-n]')!);

  // la première phrase est déjà là quand la section se fige
  gsap.set(items.slice(1), { autoAlpha: 0, y: 60, filter: 'blur(12px)' });
  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: {
      trigger: sec,
      start: 'top top',
      end: `+=${(items.length - 0.4) * 100}%`,
      pin: sec.querySelector('[data-say-pin]'),
      scrub: 0.6,
      anticipatePin: 1,
      onUpdate: (st) => {
        const i = Math.min(items.length - 1, Math.floor(st.progress * items.length));
        dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
      },
    },
  });
  items.forEach((it, i) => {
    const n = nums[i];
    const target = Number(n.dataset.sayN);
    if (i > 0) {
      const o = { v: target - 8 };
      tl.to(it, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.35 }, i - 0.2)
        .fromTo(n, { scale: 0.86 }, { scale: 1, duration: 0.6 }, i - 0.2)
        .fromTo(o, { v: target - 8 }, { v: target, duration: 0.3, ease: 'power3.out', onUpdate: () => (n.textContent = String(Math.round(o.v))) }, i - 0.2);
    }
    if (i < items.length - 1) tl.to(it, { autoAlpha: 0, y: -60, filter: 'blur(12px)', duration: 0.3, ease: 'power2.in' }, i + 0.5);
  });
}

export function expandFilm(isDesktop: boolean) {
  document.querySelectorAll<HTMLElement>('[data-expand]').forEach((box) => {
    const film = box.firstElementChild as HTMLElement | null;
    if (!film) return;
    const img = film.querySelector('img');
    const meta = film.querySelector<HTMLElement>('.yt__play');
    const start = isDesktop ? 'inset(22% 24% 22% 24% round 2rem)' : 'inset(30% 6% 30% 6% round 1.25rem)';
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: box, start: 'top top', end: '+=120%', pin: true, scrub: true, anticipatePin: 1 },
    });
    tl.fromTo(film, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0% round 0rem)', duration: 1, ease: 'power2.inOut' }, 0);
    if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0);
    if (meta) tl.fromTo(meta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 0.75);
  });
}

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
