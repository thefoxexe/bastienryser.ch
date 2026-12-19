import { gsap } from 'gsap';

const KEY = 'br:transition';

function isInternal(a: HTMLAnchorElement, e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download')) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname) return false;
  return true;
}

/** Sortie : le contenu s'efface en fondu, puis on navigue. */
export function initTransitions() {
  let busy = false;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    if (!a || busy || !isInternal(a, e)) return;
    e.preventDefault();
    busy = true;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
    gsap.to('main, footer', {
      autoAlpha: 0,
      y: -12,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: () => (location.href = a.href),
    });
  });

  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    busy = false;
    gsap.set('main, footer', { autoAlpha: 1, y: 0 });
  });
}

/** Entrée : le contenu apparaît en fondu. */
export function fadeIn(): Promise<void> {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
  const root = document.documentElement;
  return new Promise((resolve) => {
    gsap.fromTo(
      'main',
      { autoAlpha: 0, y: 12 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.5,
        ease: 'power2.out',
        onStart: () => {
          root.classList.remove('is-entering');
          resolve();
        },
      },
    );
  });
}
