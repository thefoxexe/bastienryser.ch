import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from '../lenis';

/** Mots qui s'allument un à un au scroll. */
export function wordScrub() {
  document.querySelectorAll<HTMLElement>('[data-word-scrub]').forEach((el) => {
    const text = (el.textContent ?? '').replace(/[ \t\n\r]+/g, ' ').trim();
    el.innerHTML = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const words = text.split(' ').map((w, i, arr) => {
      const s = document.createElement('span');
      s.textContent = w + (i < arr.length - 1 ? ' ' : '');
      vis.appendChild(s);
      return s;
    });
    el.append(sr, vis);
    gsap.fromTo(
      words,
      // 0.38 : contraste ≥ 3:1 (grand texte) même avant l'animation
      { opacity: 0.38 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
      },
    );
  });
}

/** Compteurs qui défilent jusqu'à leur valeur. */
export function counters() {
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count);
    const from = to > 1000 ? to - 40 : 0;
    const o = { v: from };
    el.textContent = String(from);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () =>
        gsap.to(o, {
          v: to,
          duration: 2,
          ease: 'expo.out',
          onUpdate: () => (el.textContent = String(Math.round(o.v))),
        }),
    });
  });
}

/** Inclinaison 3D qui suit la souris. */
export function tilt() {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const inner = el.querySelector<HTMLElement>('[data-tilt-inner]');
    if (!inner || el.closest('[data-float-media]')) return;
    const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.8, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ry(x * 16);
      rx(-y * 16);
    });
    el.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  });
}

/** Liste dont le survol fait apparaître un média qui suit le curseur. */
export function hoverMedia() {
  const fm = document.querySelector<HTMLElement>('[data-float-media]');
  const list = document.querySelector<HTMLElement>('[data-hover-list]');
  if (!fm || !list) return;
  const slides = new Map<string, HTMLElement>();
  fm.querySelectorAll<HTMLElement>('[data-float-slide]').forEach((s) => slides.set(s.dataset.floatSlide!, s));

  gsap.set(fm, { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 0 });
  const xTo = gsap.quickTo(fm, 'x', { duration: 0.7, ease: 'power3' });
  const yTo = gsap.quickTo(fm, 'y', { duration: 0.7, ease: 'power3' });
  const rTo = gsap.quickTo(fm, 'rotation', { duration: 0.9, ease: 'power3' });
  let lastX = 0;
  let current: HTMLElement | null = null;

  list.addEventListener('pointermove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6));
    lastX = e.clientX;
  });
  list.querySelectorAll<HTMLElement>('[data-hover-item]').forEach((item) => {
    item.addEventListener('pointerenter', (e) => {
      if ((e as PointerEvent).pointerType !== 'mouse') return;
      const s = slides.get(item.dataset.hoverItem!);
      if (!s || s === current) return;
      gsap.set(s, { zIndex: 2 });
      if (current) gsap.set(current, { zIndex: 1 });
      gsap.fromTo(s, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.out' });
      const prev = current;
      current = s;
      if (prev) gsap.to(prev, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7, delay: 0.2, ease: 'expo.out' });
    });
  });
  list.addEventListener('pointerenter', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    gsap.to(fm, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'expo.out' });
  });
  list.addEventListener('pointerleave', () => {
    gsap.to(fm, { autoAlpha: 0, scale: 0.6, duration: 0.5, ease: 'expo.out' });
    if (current) gsap.set(current, { clipPath: 'inset(100% 0% 0% 0%)' });
    current = null;
  });
}

/** Cartes empilées (position sticky) : la carte recouverte recule. */
export function stackCards() {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-stack-card]'));
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next) return;
    const inner = card.querySelector<HTMLElement>('[data-stack-inner]')!;
    const shade = card.querySelector<HTMLElement>('[data-stack-shade]');
    const st = { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true };
    gsap.to(inner, { scale: 0.9, rotationX: 8, transformPerspective: 1200, ease: 'none', scrollTrigger: st });
    if (shade) gsap.to(shade, { opacity: 0.7, ease: 'none', scrollTrigger: st });
  });
}

/** Marquees : vitesse, sens et inclinaison suivent le scroll. */
export function marquees() {
  gsap.utils.toArray<HTMLElement>('[data-marquee]').forEach((root) => {
    const track = root.querySelector<HTMLElement>('[data-marquee-track]')!;
    const reverse = !!root.closest('[data-marquee-reverse]');
    const loop = gsap.fromTo(
      track,
      { xPercent: reverse ? -50 : 0 },
      { xPercent: reverse ? 0 : -50, duration: 30, ease: 'none', repeat: -1 },
    );
    const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
    const boost = { v: 1 };
    let dir = 1;
    ScrollTrigger.create({
      trigger: root,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
      onUpdate: (self) => {
        const v = self.getVelocity();
        dir = self.direction;
        skew(gsap.utils.clamp(-12, 12, v / -260));
        gsap.to(boost, {
          v: gsap.utils.clamp(1, 8, 1 + Math.abs(v) / 300),
          duration: 0.2,
          overwrite: true,
          onUpdate: () => loop.timeScale(boost.v * dir),
          onComplete: () => {
            skew(0);
            gsap.to(boost, { v: 1, duration: 1.4, ease: 'power2.out', onUpdate: () => loop.timeScale(boost.v * dir) });
          },
        });
      },
    });
  });
}

/** Badge circulaire : tourne en continu, accélère avec le scroll. */
export function badges() {
  document.querySelectorAll<SVGElement>('[data-badge-ring]').forEach((ring) => {
    const spin = gsap.to(ring, { rotation: 360, duration: 14, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    ScrollTrigger.create({
      onUpdate: (self) => {
        spin.timeScale(1 + Math.min(8, Math.abs(self.getVelocity()) / 250));
        gsap.to(spin, { timeScale: 1, duration: 1, overwrite: true });
      },
    });
  });
}

/** Parallaxe du hero d'accueil et des en-têtes de page. */
export function heroScroll() {
  const hero = document.querySelector<HTMLElement>('[data-hero], [data-phero]');
  if (!hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  const lines = hero.querySelectorAll<HTMLElement>('[data-intro-chars]');
  lines.forEach((l, i) => gsap.to(l, { xPercent: i % 2 ? 8 : -8, ease: 'none', scrollTrigger: st }));
  const title = hero.querySelector('h1');
  if (title) gsap.to(title, { yPercent: 25, ease: 'none', scrollTrigger: st });
  const portrait = hero.querySelector('[data-intro-portrait]');
  if (portrait) gsap.to(portrait, { yPercent: -30, ease: 'none', scrollTrigger: st });
  const topo = hero.querySelector('[data-topo]')?.parentElement;
  if (topo) gsap.fromTo(topo, { opacity: 1 }, { opacity: 0.25, ease: 'none', scrollTrigger: st });
}

/** Vidéo : d'une carte au plein écran, épinglée pendant le scroll. */
export function filmExpand(isDesktop: boolean) {
  document.querySelectorAll<HTMLElement>('[data-film]').forEach((film) => {
    const frame = film.querySelector<HTMLElement>('[data-film-frame]')!;
    const video = frame.querySelector('video');
    const overlay = film.querySelector<HTMLElement>('[data-film-overlay]');
    const start = isDesktop ? 'inset(24% 32% 24% 32% round 18px)' : 'inset(28% 10% 28% 10% round 12px)';
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: frame, start: 'top top', end: '+=130%', pin: true, scrub: 0.6, anticipatePin: 1 },
    });
    tl.fromTo(frame, { clipPath: start }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo(video, { scale: 1.4 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0);
    if (overlay)
      tl.fromTo(overlay.children, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }, 0.7);
  });
}

/** Barre de progression du scroll dans le header. */
export function progressBar() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
}

/** Footer : le nom géant se révèle lettre par lettre. */
export function footerName(split: (el: HTMLElement) => HTMLElement[]) {
  const name = document.querySelector<HTMLElement>('[data-footer-name]');
  if (!name) return;
  const chars = Array.from(name.querySelectorAll<HTMLElement>('[data-footer-line]')).flatMap((l) => split(l));
  gsap.fromTo(
    chars,
    { yPercent: 110, rotate: 8 },
    {
      yPercent: 0,
      rotate: 0,
      ease: 'power3.out',
      stagger: 0.05,
      scrollTrigger: { trigger: name, start: 'top bottom', end: 'bottom bottom', scrub: 0.8 },
    },
  );
  const next = document.querySelector<HTMLElement>('[data-next-title]');
  if (next)
    gsap.from(next, {
      yPercent: 60,
      opacity: 0,
      duration: 1.2,
      ease: 'expo.out',
      scrollTrigger: { trigger: next, start: 'top 95%', once: true },
    });
}

/** Horloge de Sion. */
export function clock() {
  const els = document.querySelectorAll<HTMLElement>('[data-clock]');
  if (!els.length) return;
  const fmt = new Intl.DateTimeFormat('fr-CH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Zurich',
  });
  const tick = () => els.forEach((el) => (el.textContent = fmt.format(new Date())));
  tick();
  setInterval(tick, 1000);
}

/** Petits utilitaires : copier l'e-mail, retour en haut. */
export function utilities() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.querySelector<HTMLElement>('[data-copy-label]');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy!);
        if (label) {
          const old = label.textContent;
          label.textContent = 'Copié ✓';
          setTimeout(() => (label.textContent = old), 1800);
        }
      } catch {}
    });
  });
  document.querySelectorAll<HTMLElement>('[data-to-top]').forEach((b) =>
    b.addEventListener('click', () => {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0, { duration: 1.6 });
      else window.scrollTo({ top: 0 });
      document.querySelector<HTMLElement>('#contenu')?.focus({ preventScroll: true });
    }),
  );
}

/** Lettres de l'e-mail qui ondulent au survol. */
export function emailWave(split: (el: HTMLElement) => HTMLElement[]) {
  document.querySelectorAll<HTMLElement>('[data-wave]').forEach((el) => {
    const host = el.closest('a') ?? el;
    const chars = split(el);
    host.addEventListener('pointerenter', () => {
      gsap.fromTo(
        chars,
        { yPercent: 0 },
        { keyframes: [{ yPercent: -100, duration: 0.25 }, { yPercent: 100, duration: 0 }, { yPercent: 0, duration: 0.35 }], ease: 'power2.inOut', stagger: 0.015 },
      );
    });
  });
}
