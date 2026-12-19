import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initLenis } from './lenis';
import { MQ, reducedMotion } from './env';
import { playPreloader } from './animations/preloader';
import { prepareIntro } from './animations/intro';
import { initTransitions, curtainIn } from './animations/transitions';
import { initMenu } from './animations/menu';
import { lineReveals, blockReveals } from './animations/reveals';
import { parcoursDesktop, parcoursMobile } from './animations/parcours';
import { lazyVideos } from './animations/video';
import { stackCards, heroScroll, filmExpand, headerAutoHide, utilities } from './animations/effects';

gsap.registerPlugin(ScrollTrigger);

const markVisited = () => {
  try {
    sessionStorage.setItem('br:visited', '1');
  } catch {}
};

async function boot() {
  const root = document.documentElement;
  utilities();

  // Mouvement réduit : tout est visible, rien ne bouge, scroll natif.
  if (reducedMotion()) {
    root.classList.add('is-loaded');
    initMenu(false);
    document.querySelectorAll('video[data-lazy-video]').forEach((v) => v.setAttribute('controls', ''));
    lazyVideos(false);
    markVisited();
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
    heroScroll();
    lineReveals();
    blockReveals();
    stackCards();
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

  if (root.classList.contains('is-first')) {
    await playPreloader();
  } else if (root.classList.contains('is-entering')) {
    root.classList.add('is-loaded');
    await curtainIn();
  } else {
    root.classList.add('is-loaded');
  }
  markVisited();

  intro();
  lenis.start();
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

boot();
