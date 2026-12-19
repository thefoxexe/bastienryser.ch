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

/** Sortie : un panneau monte, puis on navigue. */
export function initTransitions() {
  const curtain = document.querySelector<HTMLElement>('[data-curtain]');
  if (!curtain) return;
  let busy = false;

  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    if (!a || busy || !isInternal(a, e)) return;
    e.preventDefault();
    busy = true;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
    gsap.fromTo(
      curtain,
      { yPercent: 100 },
      { yPercent: 0, duration: 0.7, ease: 'expo.inOut', onComplete: () => (location.href = a.href) },
    );
    gsap.to('main', { y: -60, duration: 0.7, ease: 'expo.inOut' });
  });

  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    busy = false;
    gsap.set(curtain, { yPercent: 100 });
    gsap.set('main', { y: 0 });
  });
}

/** Entrée : la page arrive couverte, le panneau continue vers le haut. */
export function curtainIn(): Promise<void> {
  const curtain = document.querySelector<HTMLElement>('[data-curtain]')!;
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
  gsap.set(curtain, { yPercent: 0 });
  return new Promise((resolve) => {
    gsap.to(curtain, {
      yPercent: -100,
      duration: 0.9,
      ease: 'expo.inOut',
      delay: 0.05,
      onStart: () => setTimeout(resolve, 350),
      onComplete: () => {
        document.documentElement.classList.remove('is-entering');
        gsap.set(curtain, { yPercent: 100 });
      },
    });
  });
}
