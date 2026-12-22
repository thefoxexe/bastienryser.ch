/** Au clic sur une vignette, on la remplace par le lecteur YouTube (sans cookies). */
export function youtubeFacades() {
  document.querySelectorAll<HTMLElement>('[data-yt]').forEach((box) => {
    const btn = box.querySelector<HTMLButtonElement>('[data-yt-play]');
    btn?.addEventListener(
      'click',
      () => {
        const id = box.dataset.yt!;
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
        f.title = btn.querySelector('.yt__title')?.textContent ?? 'Vidéo YouTube';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        box.append(f);
        btn.remove();
        f.focus();
      },
      { once: true },
    );
  });
}
