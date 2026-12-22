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
import { youtubeFacades } from './animations/youtube';
import { docks } from './animations/dock';
import { reels } from './animations/reel';
import { sayPinned, expandFilm, unveil } from './animations/apple';
import { scrollFx } from './animations/scrollfx';
import { heroOpen, bandSlide, pathScroll } from './animations/home';
import {
  stackCards,
  filmExpand,
  headerAutoHide,
  readingProgress,
  utilities,
} from './animations/effects';

gsap.registerPlugin(ScrollTrigger);
// Sur téléphone, la barre d’adresse qui se cache ne doit pas tout recalculer (sauts, blanc en bas)
ScrollTrigger.config({ ignoreMobileResize: true });

async function boot() {
  const root = document.documentElement;
  utilities();
  youtubeFacades();

  // Mouvement réduit : tout est visible, rien ne bouge, scroll natif.
  if (reducedMotion()) {
    initMenu(false);
    document.querySelectorAll('video[data-lazy-video]').forEach((v) => v.setAttribute('controls', ''));
    lazyVideos(false);
    docks(false);
    reels(false);
    return;
  }

  const lenis = initLenis();
  lenis.stop();
  window.scrollTo(0, 0);

  initMenu(true);
  initTransitions();
  lazyVideos(true);
  docks(true);
  reels(true);

  const intro = prepareIntro();
  await document.fonts?.ready;

  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    lineReveals();
    blockReveals();
    scrollFx();
    sayPinned();
    unveil();
    stackCards();
    readingProgress();
    headerAutoHide();
  });
  mm.add(MQ.desktop, () => {
    heroOpen(false);
    bandSlide();
    const offPath = pathScroll(true);
    const off = parcoursDesktop();
    filmExpand(true);
    expandFilm(true);
    return () => {
      offPath?.();
      off?.();
    };
  });
  mm.add(MQ.mobile, () => {
    heroOpen(innerWidth < 768);
    bandSlide();
    pathScroll(false);
    parcoursMobile();
    filmExpand(false);
    expandFilm(false);
  });

  if (root.classList.contains('is-entering')) await fadeIn();

  intro();
  lenis.start();
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

boot();
