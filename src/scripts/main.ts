import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initLenis } from './lenis';
import { MQ, reducedMotion } from './env';
import { prepareIntro } from './animations/intro';
import { initTransitions, fadeIn } from './animations/transitions';
import { initMenu } from './animations/menu';
import { lineReveals, blockReveals } from './animations/reveals';
import { parcoursDesktop, parcoursMobile } from './animations/parcours';
import { lazyVideos } from './animations/video';
import {
  stackCards,
  filmExpand,
  headerAutoHide,
  readingProgress,
  utilities,
} from './animations/effects';

gsap.registerPlugin(ScrollTrigger);

async function boot() {
  const root = document.documentElement;
  utilities();

  // Mouvement réduit : tout est visible, rien ne bouge, scroll natif.
  if (reducedMotion()) {
    initMenu(false);
    document.querySelectorAll('video[data-lazy-video]').forEach((v) => v.setAttribute('controls', ''));
    lazyVideos(false);
    if (root.classList.contains('has-game') && document.querySelector('[data-game]')) {
      const { initGame } = await import('./game');
      initGame(null, true);
    }
    return;
  }

  const lenis = initLenis();
  lenis.stop();
  window.scrollTo(0, 0);

  initMenu(true);
  initTransitions();
  lazyVideos(true);

  const intro = prepareIntro();
  await document.fonts?.ready;

  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    lineReveals();
    blockReveals();
    stackCards();
    readingProgress();
    headerAutoHide();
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

  if (root.classList.contains('is-entering')) await fadeIn();

  intro();
  lenis.start();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh());

  // Le drone modélisé (Blender) qui se balade au défilement
  if (root.classList.contains('has-world') && document.querySelectorAll('[data-fly]').length > 1) {
    const start = () => import('./drone/flyer').then((m) => m.initFlyer()).catch(() => {});
    'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1200);
  }

  // Le jeu (three.js + relief swisstopo) : chargé à part, seulement si WebGL tient la route
  if (root.classList.contains('has-game') && document.querySelector('[data-game]')) {
    const { initGame } = await import('./game');
    initGame(lenis, false);
  }
}

boot();
