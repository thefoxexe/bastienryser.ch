/**
 * Shorts YouTube sans interface : chargés muets en boucle à l'approche,
 * l'affiche reste par-dessus tant que la vidéo ne joue pas ; un toucher met ou coupe le son.
 */
export function reels(autoplay: boolean) {
  document.querySelectorAll<HTMLElement>('[data-reel]').forEach((box) => {
    const id = box.dataset.reel!;
    const tap = box.querySelector<HTMLButtonElement>('[data-reel-tap]')!;
    const label = box.querySelector<HTMLElement>('[data-reel-label]');
    const base = label?.textContent?.split(' : ')[0] ?? '';
    let frame: HTMLIFrameElement | null = null;
    let sound = false;

    const send = (func: string, args: unknown[] = []) =>
      frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');

    const load = (withSound: boolean) => {
      if (frame) return;
      const q = new URLSearchParams({
        autoplay: '1',
        mute: withSound ? '0' : '1',
        loop: '1',
        playlist: id,
        controls: '0',
        disablekb: '1',
        fs: '0',
        rel: '0',
        iv_load_policy: '3',
        playsinline: '1',
        enablejsapi: '1',
        origin: location.origin,
      });
      frame = document.createElement('iframe');
      frame.src = `https://www.youtube.com/embed/${id}?${q}`;
      frame.title = base;
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.addEventListener('load', () => {
        // Demande les événements du lecteur pour savoir quand la vidéo joue vraiment
        frame?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id }), '*');
      });
      box.prepend(frame);
    };

    window.addEventListener('message', (e) => {
      if (!frame || e.source !== frame.contentWindow) return;
      try {
        const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        const state = d?.info?.playerState;
        // 1 = lecture : on laisse au titre de YouTube le temps de disparaître avant de montrer la vidéo
        if (state === 1 && !box.classList.contains('is-live')) setTimeout(() => box.classList.add('is-live'), 1200);
      } catch {
        /* message d'un autre lecteur */
      }
    });

    tap.addEventListener('click', () => {
      sound = !sound;
      if (!frame) load(sound);
      else if (sound) {
        send('unMute');
        send('setVolume', [100]);
        send('playVideo');
      } else send('mute');
      box.classList.toggle('is-sound', sound);
      tap.setAttribute('aria-pressed', String(sound));
      if (label) label.textContent = `${base} : ${sound ? 'couper' : 'activer'} le son`;
    });

    if (!autoplay) return;
    new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) load(false);
        else if (frame) send('pauseVideo');
        if (e.isIntersecting && frame) send('playVideo');
      },
      { rootMargin: '300px' },
    ).observe(box);
  });
}
