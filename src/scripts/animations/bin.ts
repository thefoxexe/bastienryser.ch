/**
 * Le bac des logiciels (téléphone) : les icônes tombent en vrac, se bousculent,
 * et on peut en attraper une pour la lancer contre les autres.
 * Petite physique maison : cercles, gravité, rebonds, frottements.
 */
type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number };

export function bins(motion: boolean) {
  document.querySelectorAll<HTMLElement>('[data-bin]').forEach((box) => {
    const els = [...box.querySelectorAll<HTMLElement>('[data-bin-item]')];
    const name = box.querySelector<HTMLElement>('[data-bin-name]');
    const show = (el: HTMLElement) => name && (name.textContent = el.dataset.name ?? '');
    els.forEach((el) => {
      el.addEventListener('focus', () => show(el));
      el.addEventListener('click', () => show(el));
    });

    let W = 0;
    let H = 0;
    let bodies: Body[] = [];
    const measure = () => {
      W = box.clientWidth;
      H = box.clientHeight;
    };
    measure();
    if (!W) return;

    const size = Math.min(68, Math.max(54, W / 5.6));
    box.style.setProperty('--sz', `${size}px`);
    const r = size / 2;

    const draw = () =>
      bodies.forEach((b) => (b.el.style.transform = `translate(${b.x - r}px, ${b.y - r}px) rotate(${b.a}rad)`));

    // Sans animation : les icônes rangées en tas, immobiles
    if (!motion) {
      const cols = Math.floor(W / (size + 8));
      bodies = els.map((el, i) => ({
        el,
        x: 12 + r + (i % cols) * (size + 8),
        y: H - 12 - r - Math.floor(i / cols) * (size + 8),
        vx: 0, vy: 0, a: 0, va: 0, r,
      }));
      draw();
      return;
    }

    // Départ : au-dessus du bac, prêtes à tomber
    bodies = els.map((el, i) => ({
      el,
      x: r + 10 + ((i * 47) % Math.max(1, W - 2 * r - 20)),
      y: -r - i * (size * 0.6),
      vx: (Math.random() - 0.5) * 2,
      vy: 0,
      a: (Math.random() - 0.5) * 0.6,
      va: 0,
      r,
    }));
    draw();

    const G = 0.55;
    const WALL = 0.35;
    let held: Body | null = null;
    let px = 0;
    let py = 0;
    let lastX = 0;
    let lastY = 0;
    let running = false;
    let started = false;
    let quiet = 0;

    const step = () => {
      for (const b of bodies) {
        if (b === held) {
          // L'icône tenue suit le doigt ; sa vitesse sert au lancer
          b.vx = (px - b.x) * 0.45;
          b.vy = (py - b.y) * 0.45;
        } else {
          b.vy += G;
          b.vx *= 0.995;
          b.vy *= 0.995;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.va = b.vx / r; // roule un peu en glissant
        b.a += b.va * 0.35;
        b.a *= 0.985;
        // Parois du bac (le haut est ouvert pour la chute)
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * WALL; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * WALL; }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * WALL; b.vx *= 0.9; }
        if (started && b.y < b.r && b.vy < 0 && b !== held) { b.y = b.r; b.vy = Math.abs(b.vy) * WALL; }
      }
      // Collisions : on écarte les icônes qui se chevauchent et on échange un peu d'élan
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const A = bodies[i];
            const B = bodies[j];
            const dx = B.x - A.x;
            const dy = B.y - A.y;
            const min = A.r + B.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const push = (min - d) / 2;
            // l'icône tenue ne recule pas : c'est elle qui pousse
            const ka = A === held ? 0 : B === held ? 2 : 1;
            const kb = B === held ? 0 : A === held ? 2 : 1;
            A.x -= nx * push * ka;
            A.y -= ny * push * ka;
            B.x += nx * push * kb;
            B.y += ny * push * kb;
            const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
            if (rv < 0) {
              const imp = -(1 + 0.25) * rv / 2;
              if (A !== held) { A.vx -= imp * nx; A.vy -= imp * ny; }
              if (B !== held) { B.vx += imp * nx; B.vy += imp * ny; }
            }
          }
        }
      }
      if (!started && bodies.every((b) => b.y > b.r)) started = true;
      draw();
      const energy = bodies.reduce((s, b) => s + Math.abs(b.vx) + Math.abs(b.vy), 0);
      quiet = energy < bodies.length * 0.05 && !held ? quiet + 1 : 0;
      // Au repos, on arrête la boucle pour ne pas consommer de batterie
      if (quiet > 40) running = false;
      if (running) requestAnimationFrame(step);
    };
    const wake = () => {
      quiet = 0;
      if (!running) {
        running = true;
        requestAnimationFrame(step);
      }
    };

    const local = (e: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };
    els.forEach((el, i) => {
      el.addEventListener('pointerdown', (e) => {
        held = bodies[i];
        [px, py] = local(e);
        [lastX, lastY] = [px, py];
        el.setPointerCapture(e.pointerId);
        el.classList.add('is-held');
        show(el);
        wake();
      });
      el.addEventListener('pointermove', (e) => {
        if (held !== bodies[i]) return;
        [lastX, lastY] = [px, py];
        [px, py] = local(e);
        px = Math.min(Math.max(px, r), W - r);
        py = Math.min(Math.max(py, r), H - r);
      });
      const release = () => {
        if (held !== bodies[i]) return;
        held.vx = Math.max(-30, Math.min(30, (px - lastX) * 1.2));
        held.vy = Math.max(-30, Math.min(30, (py - lastY) * 1.2));
        held = null;
        el.classList.remove('is-held');
        wake();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    });

    // Un toucher dans le vide du bac secoue tout
    box.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-bin-item]')) return;
      bodies.forEach((b) => {
        b.vx += (Math.random() - 0.5) * 10;
        b.vy -= 6 + Math.random() * 6;
      });
      wake();
    });

    addEventListener('resize', () => {
      measure();
      wake();
    });

    // La chute commence quand le bac arrive à l'écran
    new IntersectionObserver(
      ([e], io) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        wake();
      },
      { threshold: 0.35 },
    ).observe(box);
  });
}
