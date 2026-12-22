/** Vidéos verticales du site : lecture muette en boucle à l'écran, son au toucher si la vidéo en a. */
export function reels(autoplay: boolean) {
  document.querySelectorAll<HTMLElement>('[data-reel]').forEach((box) => {
    const video = box.querySelector<HTMLVideoElement>('[data-reel-video]')!;
    const source = video.querySelector<HTMLSourceElement>('source[data-src]');
    const tap = box.querySelector<HTMLButtonElement>('[data-reel-tap]');
    const label = box.querySelector<HTMLElement>('[data-reel-label]');
    let loaded = false;
    const load = () => {
      if (loaded || !source) return;
      source.src = source.dataset.src!;
      video.load();
      loaded = true;
    };

    tap?.addEventListener('click', () => {
      load();
      video.muted = !video.muted;
      if (!video.muted) video.volume = 1;
      void video.play().catch(() => {});
      box.classList.toggle('is-sound', !video.muted);
      tap.setAttribute('aria-pressed', String(!video.muted));
      if (label) label.textContent = video.muted ? 'Activer le son' : 'Couper le son';
    });

    if (!autoplay) {
      video.controls = true;
      load();
      return;
    }
    new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          load();
          void video.play().catch(() => {});
        } else if (loaded) video.pause();
      },
      { rootMargin: '200px' },
    ).observe(box);
  });
}
