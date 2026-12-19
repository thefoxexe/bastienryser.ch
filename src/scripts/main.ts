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
import { opening, openState, yearBreaks, drawScene, stakeScene, mapScene, storyHud } from './animations/story';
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
    opening();
    yearBreaks();
    drawScene();
    stakeScene();
    mapScene();
    storyHud();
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

  // Maquette 3D : chargée à part (three.js) si WebGL est disponible
  if (root.classList.contains('has-world') && document.querySelector('[data-world]')) {
    const { initWorld } = await import('./world/world');
    initWorld();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }

  // Survol 3D de Sion : chargé à part, après le reste
  if (document.querySelector('[data-earth]')) {
    const { initEarth } = await import('./animations/earth');
    initEarth(openState).catch(() => {});
  }
}

boot();
