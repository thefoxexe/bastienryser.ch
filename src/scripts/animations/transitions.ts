import { gsap } from 'gsap';
import { splitChars } from '../split';

const KEY = 'br:transition';

const curtain = () => {
  const root = document.querySelector<HTMLElement>('[data-curtain]')!;
  return {
    root,
    a: root.querySelector<HTMLElement>('[data-curtain-a]')!,
    b: root.querySelector<HTMLElement>('[data-curtain-b]')!,
    label: root.querySelector<HTMLElement>('[data-curtain-label]')!,
    meta: root.querySelector<HTMLElement>('[data-curtain-meta]')!,
  };
};

function isInternal(a: HTMLAnchorElement, e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download')) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname) return false; // ancre ou même page
  return true;
}

function labelFor(a: HTMLAnchorElement) {
  if (a.dataset.label) return a.dataset.label;
  const path = new URL(a.href).pathname.replace(/\/$/, '') || '/';
  const map: Record<string, string> = {
    '/': 'Accueil',
    '/profil': 'Profil',
    '/parcours': 'Parcours',
    '/formation': 'Formation',
    '/a-cote': 'À côté',
    '/contact': 'Contact',
  };
  return map[path] ?? 'Bastien Ryser';
}

/** Rideau de sortie puis navigation. */
export function initTransitions(onLeave?: () => void) {
  let busy = false;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a') as HTMLAnchorElement | null;
    if (!a || !isInternal(a, e) || busy) return;
    e.preventDefault();
    busy = true;
    onLeave?.();
    const label = labelFor(a);
    const c = curtain();
    c.label.textContent = label;
    const chars = splitChars(c.label);
    c.root.classList.add('is-active');
    try {
      sessionStorage.setItem(KEY, label);
    } catch {}
    gsap
      .timeline({ onComplete: () => (location.href = a.href) })
      .fromTo(c.a, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: 'expo.inOut' })
      .fromTo(c.b, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: 'expo.inOut' }, 0.12)
      .fromTo(chars, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.03 }, 0.55)
      .fromTo(c.meta, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.6);
  });

  // Retour arrière (bfcache) : on retire le rideau
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    busy = false;
    const c = curtain();
    c.root.classList.remove('is-active');
    gsap.set([c.a, c.b], { yPercent: 100 });
  });
}

/** Rideau d'entrée : la page arrive couverte, on la découvre. */
export function curtainIn(): Promise<void> {
  const root = document.documentElement;
  let label = '';
  try {
    label = sessionStorage.getItem(KEY) ?? '';
    sessionStorage.removeItem(KEY);
  } catch {}
  const c = curtain();
  c.label.textContent = label;
  const chars = splitChars(c.label);
  gsap.set([c.a, c.b], { yPercent: 0 });

  return new Promise((resolve) => {
    gsap
      .timeline({
        onComplete: () => {
          root.classList.remove('is-entering');
          gsap.set([c.a, c.b], { yPercent: 100 });
        },
      })
      .to(chars, { yPercent: -110, duration: 0.5, ease: 'power3.in', stagger: 0.02 }, 0.1)
      .to(c.meta, { autoAlpha: 0, duration: 0.3 }, 0.1)
      .to(c.b, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 0.4)
      .to(c.a, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 0.5)
      .add(() => resolve(), 0.75);
  });
}
