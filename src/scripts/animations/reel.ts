/** Vidéos verticales YouTube : lecture muette en boucle quand elles sont à l'écran, son sur demande. */
export function reels(autoplay: boolean) {
  document.querySelectorAll<HTMLElement>('[data-reel]').forEach((box) => {
    const id = box.dataset.reel!;
    const title = box.dataset.reelTitle ?? 'Vidéo';
    let frame: HTMLIFrameElement | null = null;

    const load = (sound: boolean) => {
      const q = new URLSearchParams({
        autoplay: '1',
        mute: sound ? '0' : '1',
        loop: '1',
        playlist: id,
        controls: sound ? '1' : '0',
        playsinline: '1',
        rel: '0',
        modestbranding: '1',
      });
      frame?.remove();
      frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?${q}`;
      frame.title = title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.tabIndex = sound ? 0 : -1;
      frame.addEventListener('load', () => box.classList.add('is-live'));
      box.prepend(frame);
      box.classList.toggle('is-sound', sound);
    };

    box.querySelector('[data-reel-sound]')?.addEventListener('click', () => {
      load(true);
      frame?.focus();
    });

    if (!autoplay) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !frame) {
          load(false);
          io.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(box);
  });
}
