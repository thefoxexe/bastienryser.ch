/**
 * Page contact : la photo s'ouvre, le titre arrive lettre par lettre, la photo suit légèrement la souris.
 * Le formulaire valide en direct et ouvre la messagerie avec le message prêt.
 */
import { gsap } from 'gsap';
import { identity } from '../data/cv';

export function contactPage() {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Entrée
  const frame = document.querySelector<HTMLElement>('[data-ct-frame]');
  const img = document.querySelector<HTMLElement>('[data-ct-img]');
  const title = document.querySelector<HTMLElement>('[data-ct-title]');
  if (motion && frame && img && title) {
    const text = title.textContent ?? '';
    title.setAttribute('aria-label', text);
    title.innerHTML = [...text].map((c) => `<span class="ch" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    const chars = title.querySelectorAll('.ch');
    gsap
      .timeline({ defaults: { ease: 'expo.out' } })
      .from(frame, { clipPath: 'inset(8% 10% 8% 10% round 1.75rem)', duration: 1.4 })
      // le dessin se trace : un balayage vertical + un léger flou qui se résorbe
      .fromTo(img, { clipPath: 'inset(0 0 100% 0)', filter: 'blur(6px)' }, { clipPath: 'inset(0 0 0% 0)', filter: 'blur(0px)', duration: 2.4, ease: 'power2.inOut' }, 0.1)
      .from(chars, { yPercent: 110, opacity: 0, rotate: 6, duration: 1.1, stagger: 0.035 }, 0.35)
      .from('[data-ct-in]', { y: 40, opacity: 0, duration: 1, stagger: 0.08 }, 0.6);

    // La photo suit doucement la souris
    if (matchMedia('(pointer: fine)').matches) {
      const xTo = gsap.quickTo(img, 'x', { duration: 1.4, ease: 'power3.out' });
      const yTo = gsap.quickTo(img, 'y', { duration: 1.4, ease: 'power3.out' });
      addEventListener('pointermove', (e) => {
        xTo((e.clientX / innerWidth - 0.5) * -28);
        yTo((e.clientY / innerHeight - 0.5) * -20);
      });
    }
  }

  // --- Message qui grandit avec le texte
  form.querySelectorAll<HTMLTextAreaElement>('[data-autogrow]').forEach((t) => {
    const fit = () => {
      t.style.height = 'auto';
      t.style.height = `${t.scrollHeight}px`;
    };
    t.addEventListener('input', fit);
  });

  // --- Copier l'e-mail
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy ?? '');
        b.textContent = 'Copié';
      } catch {
        b.textContent = 'Sélectionne et copie';
      }
      setTimeout(() => (b.textContent = 'Copier'), 2000);
    });
  });

  // --- Validation et envoi
  const status = form.querySelector<HTMLElement>('[data-status]');
  const btn = form.querySelector<HTMLElement>('[data-send]');
  const btnTxt = form.querySelector<HTMLElement>('[data-send-txt]');
  const field = (n: string) => form.querySelector<HTMLElement>(`[data-field="${n}"]`);
  const ok = {
    name: (v: string) => v.trim().length > 1,
    email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
    message: (v: string) => v.trim().length > 2,
  } as const;

  (Object.keys(ok) as (keyof typeof ok)[]).forEach((n) => {
    const el = form.elements.namedItem(n) as HTMLInputElement;
    el.addEventListener('input', () => {
      if (ok[n](el.value)) {
        field(n)?.classList.remove('is-bad');
        el.removeAttribute('aria-invalid');
      }
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    let first: HTMLElement | null = null;
    (Object.keys(ok) as (keyof typeof ok)[]).forEach((n) => {
      const el = form.elements.namedItem(n) as HTMLInputElement;
      const good = ok[n](String(data.get(n) ?? ''));
      const f = field(n);
      f?.classList.remove('is-bad');
      if (!good) {
        void f?.offsetWidth;
        f?.classList.add('is-bad');
        el.setAttribute('aria-invalid', 'true');
        first ??= el;
      } else el.removeAttribute('aria-invalid');
    });
    if (first) {
      (first as HTMLElement).focus();
      if (status) status.textContent = 'Il manque des informations.';
      return;
    }
    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim();
    const topic = String(data.get('topic'));
    const subject = `[${topic}] Message de ${name}`;
    const body = `${String(data.get('message')).trim()}\n\n${name}\n${email}`;
    btn?.classList.add('is-done');
    if (btnTxt) btnTxt.textContent = 'Ta messagerie s’ouvre…';
    if (status) status.textContent = 'Ta messagerie s’ouvre avec le message prêt.';
    location.href = `mailto:${identity.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setTimeout(() => {
      btn?.classList.remove('is-done');
      if (btnTxt) btnTxt.textContent = 'Envoyer';
    }, 4000);
  });
}
