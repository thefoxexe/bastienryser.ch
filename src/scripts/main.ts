import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initLenis } from './lenis';
import { MQ, finePointer, reducedMotion } from './env';
import { splitChars } from './split';
import { playPreloader } from './animations/preloader';
import { prepareIntro } from './animations/intro';
import { initTransitions, curtainIn } from './animations/transitions';
import { initMenu } from './animations/menu';
import { initCursor } from './animations/cursor';
import { initMagnetic } from './animations/magnetic';
import { lineReveals, blockReveals } from './animations/reveals';
import { parcoursDesktop, parcoursMobile } from './animations/parcours';
import { lazyVideos } from './animations/video';
import { initTopo } from './animations/topo';
import { scrambles } from './animations/scramble';
import {
  wordScrub,
  counters,
  tilt,
  hoverMedia,
  stackCards,
  marquees,
  badges,
  heroScroll,
  filmExpand,
  progressBar,
  footerName,
  clock,
  utilities,
  emailWave,
} from './animations/effects';

gsap.registerPlugin(ScrollTrigger);

const topos = () => document.querySelectorAll<HTMLCanvasElement>('canvas[data-topo]');

async function boot() {
  const root = document.documentElement;
  clock();
  utilities();

  // ---------- Mouvement réduit : tout est visible, rien ne bouge ----------
  if (reducedMotion()) {
    root.classList.add('is-loaded');
    initMenu(false);
    topos().forEach((c) => initTopo(c, { animate: false }));
    document.querySelectorAll('video[data-lazy-video]').forEach((v) => v.setAttribute('controls', ''));
    lazyVideos(false);
    try {
      sessionStorage.setItem('br:visited', '1');
    } catch {}
    return;
  }

  const lenis = initLenis();
  lenis.stop();
  window.scrollTo(0, 0);

  initMenu(true);
  initTransitions();

  if (finePointer()) {
    initCursor();
    initMagnetic();
    tilt();
    hoverMedia();
  }

  lazyVideos(true);
  scrambles();

  const intro = prepareIntro();
  await document.fonts?.ready;

  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    heroScroll();
    lineReveals();
    blockReveals();
    wordScrub();
    counters();
    marquees();
    badges();
    stackCards();
    progressBar();
    footerName(splitChars);
    emailWave(splitChars);
  });
  mm.add(MQ.desktop, () => {
    const off = parcoursDesktop();
    filmExpand(true);
    return off;
  });
  mm.add(MQ.mobile, () => {
    parcoursMobile();
    filmExpand(false);
  });

  // ---------- Entrée : preloader (1re visite) ou rideau (navigation) ----------
  if (root.classList.contains('is-first')) {
    await playPreloader();
  } else if (root.classList.contains('is-entering')) {
    root.classList.add('is-loaded');
    await curtainIn();
  } else {
    root.classList.add('is-loaded');
  }
  try {
    sessionStorage.setItem('br:visited', '1');
  } catch {}

  intro();
  lenis.start();
  // Le fond WebGL démarre une fois l'intro lancée, quand le navigateur est libre
  const startTopo = () => topos().forEach((c) => initTopo(c, { animate: true }));
  'requestIdleCallback' in window ? requestIdleCallback(startTopo, { timeout: 1200 }) : setTimeout(startTopo, 400);
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

boot();
