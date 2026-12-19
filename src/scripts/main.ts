import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initLenis } from './lenis';
import { MQ, finePointer, reducedMotion } from './env';
import { playPreloader } from './animations/preloader';
import { prepareHero, heroScroll } from './animations/hero';
import { initCursor } from './animations/cursor';
import { initMagnetic } from './animations/magnetic';
import { lineReveals, blockReveals } from './animations/reveals';
import { parcoursDesktop, parcoursMobile } from './animations/parcours';
import { marquees } from './animations/marquee';
import { filmExpand } from './animations/film';
import { footerReveal } from './animations/footer';
import { lazyVideos } from './animations/video';

gsap.registerPlugin(ScrollTrigger);

async function boot() {
  const root = document.documentElement;

  // Mouvement réduit : tout le contenu reste visible, aucune animation, scroll natif,
  // vidéos sur leur image fixe avec les contrôles natifs.
  if (reducedMotion()) {
    root.classList.add('is-loaded');
    document.querySelectorAll('video[data-lazy-video]').forEach((v) => v.setAttribute('controls', ''));
    lazyVideos(false);
    return;
  }

  const lenis = initLenis();
  lenis.stop();
  window.scrollTo(0, 0);

  if (finePointer()) {
    initCursor();
    initMagnetic();
  }

  lazyVideos(true);

  // États initiaux posés pendant que le preloader couvre l'écran
  const heroIn = prepareHero();
  await document.fonts?.ready;

  const mm = gsap.matchMedia();
  mm.add(MQ.motion, () => {
    heroScroll();
    lineReveals();
    blockReveals();
    marquees();
    footerReveal();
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

  await playPreloader();
  heroIn?.();
  lenis.start();
  ScrollTrigger.refresh();

  window.addEventListener('load', () => ScrollTrigger.refresh());
}

boot();
