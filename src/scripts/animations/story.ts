/**
 * Accueil « histoire » : ouverture épinglée, intertitres d'années,
 * scènes dessinées épinglées et repère d'année fixe.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { splitChars } from '../split';

export const openState = { p: 0 };

/** Ouverture : la photo du Valais « descend », les légendes s'enchaînent, puis un volet clair. */
export function opening() {
  const section = document.querySelector<HTMLElement>('[data-opening]');
  if (!section) return;
  const stage = section.querySelector<HTMLElement>('[data-earth-stage]')!;
  const img = section.querySelector<HTMLElement>('[data-op-media] img');
  const intro = section.querySelector<HTMLElement>('[data-earth-intro]');
  const hint = section.querySelector<HTMLElement>('.op__hint');
  const wipe = section.querySelector<HTMLElement>('[data-op-wipe]');
  const caps = gsap.utils.toArray<HTMLElement>('[data-earth-cap]', section);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: stage, start: 'top top', end: '+=300%', pin: true, scrub: 1, anticipatePin: 1 },
  });
  tl.to(openState, { p: 1, duration: 1 }, 0);
  // Sans 3D : lente plongée dans la photo, vers la vallée
  if (img) tl.fromTo(img, { scale: 1, xPercent: 0 }, { scale: 1.9, xPercent: 8, yPercent: 6, duration: 0.92, ease: 'power1.in' }, 0);
  if (intro) tl.to(intro, { autoAlpha: 0, y: -40, duration: 0.1 }, 0.06);
  if (hint) tl.to(hint, { autoAlpha: 0, duration: 0.05 }, 0.04);
  caps.forEach((cap) => {
    const at = Number(cap.dataset.earthCap);
    tl.fromTo(cap, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.07 }, at);
    tl.to(cap, { autoAlpha: 0, y: -40, duration: 0.06 }, at + (at > 0.7 ? 0.12 : 0.17));
  });
  // Entrée dans la bulle : un cercle clair s'ouvre au centre
  const ring = section.querySelector<HTMLElement>('[data-op-ring]');
  if (ring) tl.fromTo(ring, { scale: 0.05, autoAlpha: 0 }, { scale: 3.4, autoAlpha: 1, duration: 0.12, ease: 'power2.in' }, 0.86);
  if (wipe)
    tl.fromTo(
      wipe,
      { clipPath: 'circle(0% at 50% 50%)' },
      { clipPath: 'circle(75% at 50% 50%)', duration: 0.1, ease: 'power2.in' },
      0.9,
    );
}

/** Intertitres : chiffres de l'année qui montent un à un, puis la phrase. */
export function yearBreaks() {
  document.querySelectorAll<HTMLElement>('[data-yb]').forEach((yb) => {
    const year = yb.querySelector<HTMLElement>('[data-yb-year]')!;
    const text = yb.querySelector<HTMLElement>('[data-yb-text]')!;
    const chars = splitChars(year, false);
    gsap.set(chars, { yPercent: 110 });
    gsap.set(text, { autoAlpha: 0, y: 24 });
    gsap
      .timeline({ scrollTrigger: { trigger: yb, start: 'top 65%', once: true } })
      .to(chars, { yPercent: 0, duration: 1.2, ease: 'power4.out', stagger: 0.08 })
      .to(text, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.45);
    // léger glissement de l'année pendant le scroll
    gsap.to(year, {
      xPercent: -4,
      ease: 'none',
      scrollTrigger: { trigger: yb, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

function pinScene(name: string, length: string) {
  const scene = document.querySelector<HTMLElement>(`[data-scene="${name}"]`);
  if (!scene) return null;
  const pin = scene.querySelector<HTMLElement>('[data-scene-pin]')!;
  const items = scene.querySelectorAll<HTMLElement>('[data-scene-item]');
  const title = scene.querySelector<HTMLElement>('.scene__title');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: pin, start: 'top top', end: `+=${length}`, pin: true, scrub: 0.8, anticipatePin: 1 },
  });
  if (title) tl.from(title, { autoAlpha: 0, y: 30, duration: 0.08 }, 0);
  if (items.length) tl.from(items, { autoAlpha: 0, y: 20, duration: 0.08, stagger: 0.1 }, 0.06);
  return { scene, tl };
}

/** Profil en travers : traits, remplissage, cotes, puis zoom sur la chaussée. */
export function drawScene() {
  if (document.documentElement.classList.contains('has-world')) return;
  const s = pinScene('draw', '220%');
  if (!s) return;
  const { scene, tl } = s;
  const art = scene.querySelector<HTMLElement>('[data-scene-art]')!;
  const lines = Array.from(scene.querySelectorAll<SVGPathElement>('[data-xs-line]'));
  lines.forEach((l) => {
    l.setAttribute('pathLength', '1');
    l.style.strokeDasharray = '1';
    l.style.strokeDashoffset = '1';
  });
  tl.to(lines, { strokeDashoffset: 0, duration: 0.45, stagger: 0.07 }, 0.05)
    .fromTo(scene.querySelector('[data-xs-fill]'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.55)
    .fromTo(scene.querySelectorAll('[data-xs-note]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05, stagger: 0.025 }, 0.6)
    .to(art, { scale: 1.45, xPercent: 6, yPercent: 8, duration: 0.25, ease: 'power2.inOut' }, 0.78);
}

/** Implantation : points un à un, puis l'emprise qui les relie. */
export function stakeScene() {
  if (document.documentElement.classList.contains('has-world')) return;
  const s = pinScene('stake', '180%');
  if (!s) return;
  const { scene, tl } = s;
  const pts = scene.querySelectorAll('[data-so-pt]');
  const outline = scene.querySelector<SVGPathElement>('[data-so-outline]')!;
  outline.setAttribute('pathLength', '1');
  outline.style.strokeDasharray = '1';
  outline.style.strokeDashoffset = '1';
  tl.fromTo(pts, { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.1, stagger: 0.12, ease: 'back.out(2)' }, 0.1)
    .to(outline, { strokeDashoffset: 0, duration: 0.3 }, 0.62)
    .fromTo(scene.querySelector('[data-so-shape]'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.9);
}

/** Carte : contour de la Suisse, Sion, puis le trajet jusqu'à Genève. */
export function mapScene() {
  if (document.documentElement.classList.contains('has-world')) return;
  const s = pinScene('map', '180%');
  if (!s) return;
  const { scene, tl } = s;
  const border = scene.querySelector<SVGPathElement>('[data-map-border]')!;
  const route = scene.querySelector<SVGPathElement>('[data-map-route]')!;
  [border, route].forEach((l) => {
    l.setAttribute('pathLength', '1');
    l.style.strokeDasharray = '1';
    l.style.strokeDashoffset = '1';
  });
  const start = scene.querySelectorAll('[data-map-pt="0"]');
  const end = scene.querySelectorAll('[data-map-pt="1"]');
  tl.fromTo(border, { fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, duration: 0.35 }, 0)
    .fromTo(start, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06, stagger: 0.04 }, 0.3)
    .to(route, { strokeDashoffset: 0, duration: 0.4, ease: 'power1.inOut' }, 0.42)
    .fromTo(end, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.8);
}

/** Repère fixe : l'année roule d'un chapitre à l'autre. */
export function storyHud() {
  if (document.documentElement.classList.contains('has-world')) return;
  const hud = document.querySelector<HTMLElement>('[data-hud]');
  if (!hud) return;
  const cols = Array.from(hud.querySelectorAll<HTMLElement>('.hud__col'));
  const label = hud.querySelector<HTMLElement>('[data-hud-label]')!;
  const setYear = (y: string) =>
    y.split('').forEach((d, i) => gsap.to(cols[i], { yPercent: -10 * Number(d), duration: 0.9, ease: 'power3.out', overwrite: true }));
  const show = (on: boolean) => gsap.to(hud, { autoAlpha: on ? 1 : 0, y: on ? 0 : 10, duration: 0.4 });

  const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
  chapters.forEach((ch) => {
    const activate = () => {
      setYear(ch.dataset.year!);
      label.textContent = ch.dataset.label ?? '';
    };
    ScrollTrigger.create({ trigger: ch, start: 'top 50%', end: 'bottom 50%', onEnter: activate, onEnterBack: activate });
  });
  ScrollTrigger.create({
    trigger: chapters[0],
    start: 'top 50%',
    endTrigger: chapters[chapters.length - 1],
    end: 'bottom 80%',
    onToggle: (self) => show(self.isActive),
  });
}
