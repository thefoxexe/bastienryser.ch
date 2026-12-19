/** Charge et lance les vidéos seulement quand elles approchent de l'écran ; pause hors écran. */
export function lazyVideos(autoplay: boolean) {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-lazy-video]');
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          const src = v.querySelector<HTMLSourceElement>('source[data-src]');
          if (src) {
            src.src = src.dataset.src!;
            src.removeAttribute('data-src');
            v.load();
          }
          if (autoplay) v.play().catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    },
    { rootMargin: '25% 0px' },
  );
  videos.forEach((v) => io.observe(v));
}
