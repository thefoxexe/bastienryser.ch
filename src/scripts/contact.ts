/**
 * Page contact « Prêt au décollage » : la télécommande ouvre le plan de vol (le formulaire),
 * et l'envoi fait décoller le drone avant d'ouvrir la messagerie avec le message prêt.
 */
import { identity } from '../data/cv';

export function contactTakeoff() {
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  const dialog = document.querySelector<HTMLDialogElement>('[data-flight]');
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!scene || !dialog || !form) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = scene.querySelector<SVGGElement>('.drone__body')!;
  const shadow = scene.querySelector<SVGElement>('.drone__shadow')!;
  const status = document.querySelector<HTMLElement>('[data-status]')!;

  // Ouvrir / fermer le plan de vol
  const open = (e?: Event) => {
    e?.preventDefault();
    if (!dialog.open) dialog.showModal();
    scene.classList.add('is-armed'); // les hélices accélèrent
    dialog.querySelector<HTMLInputElement>('input')?.focus();
  };
  scene.querySelectorAll('[data-open-form]').forEach((a) => a.addEventListener('click', open));
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!scene.classList.contains('is-gone')) scene.classList.remove('is-armed');
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // clic sur le fond
  });
  if (location.hash === '#plan-de-vol') open();

  // Décollage : le drone monte (il grossit, l'ombre reste au sol) puis file hors champ
  const takeoff = () => {
    scene.classList.add('is-armed');
    if (still) {
      scene.classList.add('is-gone');
      return Promise.resolve();
    }
    const ease = 'cubic-bezier(.6,0,.4,1)';
    shadow.animate(
      [
        { opacity: 0.45, transform: 'scale(1)' },
        { opacity: 0.2, transform: 'scale(.7)', offset: 0.45 },
        { opacity: 0, transform: 'scale(.5)' },
      ],
      { duration: 2200, easing: ease, fill: 'forwards' },
    );
    const a = body.animate(
      [
        { transform: 'translate(0,0) scale(1) rotate(0)' },
        { transform: 'translate(-6px,-10px) scale(1.18) rotate(-3deg)', offset: 0.35 },
        { transform: 'translate(10px,-30px) scale(1.32) rotate(4deg)', offset: 0.55 },
        { transform: 'translate(160px,-900px) scale(1.7) rotate(18deg)' },
      ],
      { duration: 2200, easing: ease, fill: 'forwards' },
    );
    return a.finished.then(() => scene.classList.add('is-gone'));
  };

  scene.querySelector('[data-again]')?.addEventListener('click', () => {
    body.getAnimations().forEach((a) => a.cancel());
    shadow.getAnimations().forEach((a) => a.cancel());
    scene.classList.remove('is-gone', 'is-armed');
  });

  // Validation et envoi
  const check = (name: string, ok: boolean) => {
    form.querySelector(`[data-err="${name}"]`)?.closest('.field')?.classList.toggle('is-bad', !ok);
    return ok;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const name = String(d.get('name') ?? '').trim();
    const email = String(d.get('email') ?? '').trim();
    const topic = String(d.get('topic') ?? '');
    const message = String(d.get('message') ?? '').trim();
    const ok = [
      check('name', name.length > 1),
      check('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
      check('message', message.length > 2),
    ];
    if (ok.includes(false)) {
      form.querySelector<HTMLElement>('.is-bad input, .is-bad textarea')?.focus();
      return;
    }
    const href =
      `mailto:${identity.email}?subject=${encodeURIComponent(`[${topic}] Message de ${name}`)}` +
      `&body=${encodeURIComponent(`${message}\n\n${name}\n${email}`)}`;
    dialog.close();
    scene.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    status.textContent = 'Le drone décolle : ta messagerie s’ouvre avec le message.';
    setTimeout(() => takeoff().then(() => (window.location.href = href)), still ? 0 : 450);
  });
}
