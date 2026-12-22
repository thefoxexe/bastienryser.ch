/**
 * Vidéos verticales YouTube : le lecteur se charge quand la vidéo arrive à l'écran,
 * tourne en boucle sans le son ; un appui met ou coupe le son.
 */
export function reels(autoplay: boolean) {
  document.querySelectorAll<HTMLElement>('[data-reel]').forEach((box) => {
    const id = box.dataset.reel!;
    const title = box.dataset.reelTitle ?? 'Vidéo';
    const tap = box.querySelector<HTMLButtonElement>('[data-reel-tap]')!;
    const label = box.querySelector<HTMLElement>('[data-reel-label]');
    let frame: HTMLIFrameElement | null = null;
    let sound = false;

    const send = (func: string, args: unknown[] = []) =>
      frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');

    const load = (withSound: boolean) => {
      const q = new URLSearchParams({
        autoplay: '1',
        mute: withSound ? '0' : '1',
        loop: '1',
        playlist: id,
        controls: '0',
        playsinline: '1',
        rel: '0',
        modestbranding: '1',
        iv_load_policy: '3',
        enablejsapi: '1',
        origin: location.origin,
      });
      frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?${q}`;
      frame.title = title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.addEventListener('load', () => {
        // le lecteur met un instant à afficher la première image
        setTimeout(() => box.classList.add('is-live'), 600);
      });
      box.prepend(frame);
    };

    const setSound = (on: boolean) => {
      sound = on;
      box.classList.toggle('is-sound', on);
      tap.setAttribute('aria-pressed', String(on));
      if (label) label.textContent = `${on ? 'Couper' : 'Activer'} le son de la vidéo « ${title} »`;
    };

    tap.addEventListener('click', () => {
      if (!frame) {
        load(true);
        setSound(true);
        return;
      }
      if (sound) {
        send('mute');
        setSound(false);
      } else {
        send('unMute');
        send('setVolume', [100]);
        send('playVideo');
        setSound(true);
      }
    });

    if (!autoplay) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !frame) {
          load(false);
          io.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    io.observe(box);
  });
}
