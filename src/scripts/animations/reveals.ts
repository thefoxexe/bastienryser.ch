import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { splitLines } from '../split';

/** Titres et paragraphes : reveal ligne par ligne dans des masques. */
export function lineReveals() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-split-lines]'));
  const triggers: ScrollTrigger[] = [];

  const build = () => {
    triggers.splice(0).forEach((t) => t.kill());
    els.forEach((el) => {
      const { lines } = splitLines(el);
      gsap.set(lines, { yPercent: 110 });
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 85%',
          once: true,
          onEnter: () =>
            gsap.to(lines, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09 }),
        }),
      );
    });
  };
  build();

  // Re-découpe si la largeur change (les lignes ne sont plus les mêmes)
  let w = window.innerWidth;
  let t: number | undefined;
  const onResize = () => {
    if (window.innerWidth === w) return;
    w = window.innerWidth;
    clearTimeout(t);
    t = window.setTimeout(() => {
      build();
      ScrollTrigger.refresh();
    }, 200);
  };
  window.addEventListener('resize', onResize);
  return () => {
    window.removeEventListener('resize', onResize);
    triggers.forEach((tr) => tr.kill());
  };
}

/** Fondus, filets, grilles, médias. */
export function blockReveals() {
  gsap.utils.toArray<HTMLElement>('[data-reveal="fade"]').forEach((el) => {
    gsap.from(el, {
      autoAlpha: 0,
      y: 24,
      duration: 1,
      ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  gsap.utils.toArray<HTMLElement>('[data-reveal="rule"]').forEach((el) => {
    gsap.from(el, {
      scaleX: 0,
      duration: 1.6,
      ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    });
  });

  gsap.utils.toArray<HTMLElement>('[data-reveal="stagger"]').forEach((group) => {
    gsap.from(group.children, {
      autoAlpha: 0,
      y: 24,
      duration: 1,
      ease: 'expo.out',
      stagger: 0.07,
      scrollTrigger: { trigger: group, start: 'top 85%', once: true },
    });
  });

  // Lignes de liste : montée + filet
  gsap.utils.toArray<HTMLElement>('[data-reveal="row"]').forEach((row, i) => {
    gsap.from(row, {
      autoAlpha: 0,
      yPercent: 40,
      duration: 1.1,
      ease: 'expo.out',
      delay: (i % 6) * 0.04,
      scrollTrigger: { trigger: row, start: 'top 92%', once: true },
    });
  });

  // Portrait hors hero : clip + zoom
  gsap.utils.toArray<HTMLElement>('[data-reveal="media-wrap"]').forEach((wrap) => {
    const media = wrap.querySelector<HTMLElement>('[data-portrait-media]');
    const img = media?.querySelector('img');
    if (!media) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top 85%', once: true } });
    tl.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
    if (img) tl.fromTo(img, { scale: 1.4 }, { scale: 1, duration: 2, ease: 'expo.out' }, 0.2);
  });

  // Images / vidéos : clip-path + léger zoom out lié au scroll
  gsap.utils.toArray<HTMLElement>('[data-reveal="media"]').forEach((fig) => {
    const box = fig.firstElementChild as HTMLElement;
    const media = box.querySelector('img, video');
    gsap.fromTo(
      box,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.5,
        ease: 'expo.inOut',
        scrollTrigger: { trigger: fig, start: 'top 85%', once: true },
      },
    );
    if (media)
      gsap.fromTo(
        media,
        { scale: 1.25 },
        { scale: 1, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
  });

  // Lignes de grille des sections (hors hero)
  gsap.utils.toArray<HTMLElement>('[data-grid-lines]').forEach((g) => {
    if (g.closest('[data-hero]')) return;
    gsap.from(g.querySelectorAll('span'), {
      scaleY: 0,
      duration: 1.6,
      ease: 'expo.inOut',
      stagger: 0.04,
      scrollTrigger: { trigger: g, start: 'top 80%', once: true },
    });
  });
}
