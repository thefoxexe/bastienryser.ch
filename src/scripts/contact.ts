/**
 * Page contact « Tu as les commandes » : on regarde à travers l'écran de pilotage du drone.
 * La souris oriente la nacelle, la télémétrie vit, le formulaire s'ouvre comme un panneau de l'app,
 * et l'envoi fait avancer le drone avant d'ouvrir la messagerie avec le message prêt.
 */
import { identity } from '../data/cv';

export function contactFly() {
  const fly = document.querySelector<HTMLElement>('[data-fly]');
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!fly || !form) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = <T extends Element = HTMLElement>(s: string) => fly.querySelector<T>(s)!;

  const cam = $('[data-cam]');
  const horizon = $('[data-horizon]');
  const ladder = $('[data-ladder]');
  const me = $<SVGElement>('[data-me]');
  const out = {
    alt: $('[data-alt]'),
    h: $('[data-h]'),
    d: $('[data-d]'),
    hs: $('[data-hs]'),
    vs: $('[data-vs]'),
    clock: $('[data-clock]'),
    bat: $('[data-bat]'),
    batBar: $('[data-bat-bar]'),
  };
  const panel = $('[data-panel]');
  const status = document.querySelector<HTMLElement>('[data-status]')!;

  // En-tête transparent seulement tant qu'on est sur la vue du drone
  const header = document.querySelector('[data-header]');
  if (header) {
    new IntersectionObserver(([e]) => header.classList.toggle('header--dark', e.intersectionRatio > 0.12), {
      threshold: [0, 0.12, 0.5],
    }).observe(fly);
  }

  if (!still) {
    fly.classList.add('is-booting');
    setTimeout(() => fly.classList.remove('is-booting'), 3200);
  }

  // État du vol
  let tx = 0, ty = 0; // cible de la nacelle (-1..1)
  let x = 0, y = 0;
  let alt = 120, dist = 0, hs = 0, vs = 0, bat = 87;
  let boost = 0; // 0 au repos, 1 pendant l'envoi
  const t0 = performance.now();

  if (matchMedia('(pointer: fine)').matches) {
    fly.addEventListener('pointermove', (e) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    });
    fly.addEventListener('pointerleave', () => (tx = ty = 0));
  }

  const fmt = (n: number, d = 1) => n.toFixed(d);
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = (now - t0) / 1000;
    // Le drone flotte un peu même sans souris
    const bobX = Math.sin(t * 0.6) * 0.08;
    const bobY = Math.sin(t * 0.9) * 0.05;
    const px = x, py = y;
    x += (tx + bobX - x) * 0.04;
    y += (ty + bobY - y) * 0.04;
    const speedX = (x - px) / Math.max(dt, 0.001);

    const zoom = 1 + boost * 0.55;
    if (!still) {
      cam.style.transform = `translate(${-x * 3}%, ${-y * 2.2 - boost * 6}%) scale(${zoom})`;
      cam.style.filter = boost > 0.05 ? `blur(${boost * 2.5}px)` : '';
      horizon.style.transform = `translateY(${y * 26}px) rotate(${-x * 9 - speedX * 1.5}deg)`;
      me.style.transform = `rotate(${x * 40}deg)`;
    }

    // Télémétrie
    const targetHs = Math.min(Math.abs(speedX) * 9 + Math.hypot(x, y) * 3 + boost * 14, 18);
    hs += (targetHs - hs) * 0.08;
    const targetVs = -y * 1.2 + boost * 6;
    vs += (targetVs - vs) * 0.08;
    alt += vs * dt;
    dist += (hs * dt) / 1000;
    out.alt.textContent = String(Math.round(alt));
    out.h.textContent = fmt(alt);
    out.d.textContent = fmt(dist, 2);
    out.hs.textContent = fmt(hs);
    out.vs.textContent = fmt(vs);
    ladder.style.transform = `translateY(${((alt * 8) % 40) - 40}px)`;

    const s = Math.floor(t);
    out.clock.textContent = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    bat = Math.max(87 - t / 45, 20);
    out.bat.textContent = String(Math.round(bat));
    out.batBar.style.width = `${bat}%`;

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Panneau du formulaire
  const opener = $<HTMLButtonElement>('[data-open]');
  const openPanel = () => {
    fly.classList.add('is-panel');
    panel.setAttribute('aria-hidden', 'false');
    panel.removeAttribute('inert');
    setTimeout(() => panel.querySelector<HTMLInputElement>('input')?.focus(), 350);
  };
  const closePanel = () => {
    fly.classList.remove('is-panel');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');
    opener.focus();
  };
  panel.setAttribute('inert', '');
  opener.addEventListener('click', openPanel);
  $('[data-close]').addEventListener('click', closePanel);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && fly.classList.contains('is-panel')) closePanel();
  });
  if (location.hash === '#ecrire') openPanel();

  // Le drone avance : zoom, montée, puis confirmation
  const go = (onDone: () => void) => {
    fly.classList.add('is-flying');
    if (still) return onDone();
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / 1800, 1);
      boost = p < 0.7 ? p / 0.7 : 1 - (p - 0.7) / 0.3; // monte puis se stabilise
      boost = Math.max(0, boost) * (p < 0.7 ? 1 : 1);
      if (p < 1) requestAnimationFrame(step);
      else {
        boost = 0;
        onDone();
      }
    };
    requestAnimationFrame(step);
  };

  $('[data-again]').addEventListener('click', () => {
    fly.classList.remove('is-sent', 'is-flying');
    form.reset();
    opener.focus();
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
    fly.classList.remove('is-panel');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('inert', '');
    status.textContent = 'Message prêt : ta messagerie s’ouvre.';
    go(() => {
      fly.classList.add('is-sent');
      fly.querySelector('.sent')?.setAttribute('aria-hidden', 'false');
      $<HTMLButtonElement>('[data-again]').focus();
      window.location.href = href;
    });
  });
}
