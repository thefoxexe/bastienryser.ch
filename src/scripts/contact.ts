/**
 * Page contact : le plan se dessine, le drone suit la souris, le cartouche se remplit,
 * et le tampon ouvre la messagerie avec le message déjà écrit.
 */
import { identity } from '../data/cv';

export function contactPlan() {
  const bp = document.querySelector<HTMLElement>('[data-bp]');
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!bp || !form) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Le décor se trace au chargement (longueur normalisée de chaque trait)
  if (!still) {
    bp.querySelectorAll<SVGGeometryElement>('.draw:not(.dash)').forEach((el, i) => {
      el.setAttribute('pathLength', '1');
      el.style.animationDelay = `${0.2 + (i % 24) * 0.04}s`;
    });
    bp.classList.add('is-drawing');
  }

  // 2. Le drone suit doucement la souris (et le décor bouge un peu)
  const drone = bp.querySelector<HTMLElement>('[data-drone]');
  const tools = [...bp.querySelectorAll<SVGElement>('[data-par]')];
  if (drone && !still && matchMedia('(pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.05;
      y += (ty - y) * 0.05;
      drone.style.transform = `translate(${x}px, ${y}px) rotate(${(tx - x) * 0.04}deg)`;
      tools.forEach((t) => {
        const k = Number(t.dataset.par);
        t.style.transform = `translate(${x * k}px, ${y * k}px)`;
      });
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    bp.addEventListener('pointermove', (e) => {
      const r = drone.getBoundingClientRect();
      const cx = r.left + r.width / 2 - x;
      const cy = r.top + r.height / 2 - y;
      // Il s'approche du curseur, sans le rejoindre
      tx = (e.clientX - cx) * 0.35;
      ty = (e.clientY - cy) * 0.35;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  }

  // 3. Le cartouche se remplit pendant qu'on écrit
  form.querySelectorAll<HTMLInputElement>('[data-bind]').forEach((inp) => {
    const out = form.querySelector<HTMLElement>(`[data-out="${inp.dataset.bind}"]`);
    const sync = () => {
      if (inp.type === 'radio' && !inp.checked) return;
      if (out) out.textContent = inp.value.trim() || '—';
    };
    inp.addEventListener('input', sync);
    inp.addEventListener('change', sync);
  });

  // 4. La cote s'allonge avec le message
  const msg = form.querySelector<HTMLTextAreaElement>('[data-msg]')!;
  const cote = form.querySelector<HTMLElement>('[data-cote]')!;
  const count = form.querySelector<HTMLElement>('[data-count]')!;
  msg.addEventListener('input', () => {
    const n = msg.value.length;
    count.textContent = String(n);
    cote.style.width = `calc(${Math.min(n / 400, 1)} * (100% - 6rem) + 0.75rem)`;
  });

  // 5. Validation puis coup de tampon
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const check = (name: string, ok: boolean) => {
    form.querySelector(`[data-err="${name}"]`)?.closest('.field')?.classList.toggle('is-bad', !ok);
    return ok;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const topic = String(data.get('topic') ?? '');
    const message = String(data.get('message') ?? '').trim();
    const ok = [
      check('name', name.length > 1),
      check('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)),
      check('message', message.length > 2),
    ];
    if (ok.includes(false)) {
      form.querySelector<HTMLElement>('.is-bad input, .is-bad textarea')?.focus();
      status.textContent = 'Il manque des informations dans le formulaire.';
      return;
    }
    form.classList.remove('is-sent');
    void form.offsetWidth;
    form.classList.add('is-sent');
    status.textContent = 'Message prêt : ta messagerie s’ouvre.';
    const subject = `[${topic}] Message de ${name}`;
    const body = `${message}\n\n${name}\n${email}`;
    const href = `mailto:${identity.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setTimeout(() => (window.location.href = href), still ? 0 : 700);
  });
}
