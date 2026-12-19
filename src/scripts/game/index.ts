/**
 * Orchestration du jeu d'accueil :
 *   1. orbite lente au-dessus de Sion (relief swisstopo) derrière le titre ;
 *   2. « Lancer le vol » : descente vers Sion, puis on entre dans la bulle ;
 *   3. on pilote un drone d'une étape à l'autre.
 */
import * as THREE from 'three';
import type Lenis from 'lenis';
import { gsap } from 'gsap';
import { createSky } from './sky';
import { createBubble, drawMapBase, MAP_R, type Input } from './bubble';

const D = Math.PI / 180;
const SION = { lat: 46.2331, lon: 7.3597, ground: 560 };

function orbitPose(dist: number, hRel: number, az: number) {
  const lat = SION.lat - (Math.cos(az * D) * dist) / 111320;
  const lon = SION.lon - (Math.sin(az * D) * dist) / (111320 * Math.cos(SION.lat * D));
  return { lat, lon, h: SION.ground + hRel, az, el: -Math.atan2(hRel, dist) / D };
}

export function initGame(lenis: Lenis | null, reduced: boolean) {
  const root = document.querySelector<HTMLElement>('[data-game]');
  if (!root) return;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-game-canvas]')!;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const startBtn = q<HTMLButtonElement>('[data-game-start]');
  const exitBtn = q<HTMLButtonElement>('[data-game-exit]');
  const wipe = q('[data-game-wipe]');
  const caps = [...root.querySelectorAll<HTMLElement>('[data-game-cap]')];
  const count = q('[data-game-count]');
  const arrow = q('[data-game-arrow]');
  const panels = [...root.querySelectorAll<HTMLElement>('[data-game-panel]')];
  const jumps = [...root.querySelectorAll<HTMLButtonElement>('[data-game-jump]')];
  const done = q('[data-game-done]');
  const gatesEl = q('[data-game-gates]');
  const toast = q('[data-game-toast]');
  const osd = q('[data-game-osd]');
  const map = q<HTMLCanvasElement>('[data-game-map]');
  const mctx = map.getContext('2d')!;
  const mapBase = document.createElement('canvas');
  const stick = q('[data-game-stick]');
  const knob = q('[data-game-knob]');

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.remove('has-world');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sky = createSky(renderer);
  const defs = panels.map((p) => ({ name: p.id, year: p.dataset.year ?? '', label: p.dataset.label ?? '' }));
  let bubble: ReturnType<typeof createBubble> | null = null;

  type Mode = 'orbit' | 'descent' | 'play';
  let mode: Mode = 'orbit';
  let visible = true;
  const orbit = { dist: 9000, h: 4200, az: 20 };

  const resize = () => {
    const w = root.clientWidth;
    const h = root.clientHeight;
    renderer.setSize(w, h, false);
    sky.resize(w, h);
    bubble?.resize(w, h);
  };
  new ResizeObserver(resize).observe(root);
  resize();

  // Le ciel est prêt : on fond la photo vers la 3D
  let skyShown = false;
  sky.tiles.addEventListener('tiles-load-end', () => {
    if (skyShown) return;
    skyShown = true;
    root.classList.add('is-sky');
  });

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(root);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });

  // ---------- Entrées ----------
  const keys = new Set<string>();
  const input: Input = { fwd: 0, turn: 0, lift: 0, boost: false };
  const touch = { x: 0, y: 0, lift: 0 };
  const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyR', 'KeyF'];
  window.addEventListener('keydown', (e) => {
    if (mode !== 'play') return;
    if (e.code === 'Escape') return exit();
    if (!GAME_KEYS.includes(e.code)) return;
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea')) return;
    e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (mode === 'play' && e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('blur', () => keys.clear());
  const k = (...c: string[]) => (c.some((x) => keys.has(x)) ? 1 : 0);
  const readInput = () => {
    // AZERTY et QWERTY : Z/W avancer, Q/A gauche
    input.fwd = k('ArrowUp', 'KeyW', 'KeyZ') - k('ArrowDown', 'KeyS') - touch.y;
    input.turn = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA', 'KeyQ') + touch.x;
    input.lift = k('Space', 'KeyE', 'KeyR') - k('ShiftLeft', 'ShiftRight', 'KeyF') + touch.lift;
    input.boost = false;
    input.fwd = THREE.MathUtils.clamp(input.fwd, -1, 1);
    input.turn = THREE.MathUtils.clamp(input.turn, -1, 1);
  };

  // Joystick tactile
  let stickId = -1;
  const moveStick = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    touch.x = x;
    touch.y = y;
    knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
  };
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  stick.addEventListener('pointermove', (e) => e.pointerId === stickId && moveStick(e));
  const releaseStick = () => {
    stickId = -1;
    touch.x = touch.y = 0;
    knob.style.transform = '';
  };
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);
  root.querySelectorAll<HTMLElement>('[data-game-lift]').forEach((b) => {
    const v = Number(b.dataset.gameLift);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      touch.lift = v;
    });
    const up = () => (touch.lift = 0);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
  });

  // ---------- Panneaux ----------
  let shown = -1;
  const showPanel = (i: number) => {
    if (i === shown) return;
    shown = i;
    panels.forEach((p, j) => {
      p.hidden = j !== i;
    });
    root.classList.toggle('has-panel', i >= 0);
    if (i >= 0) jumps[i]?.classList.add('is-seen');
  };

  jumps.forEach((b, i) =>
    b.addEventListener('click', () => {
      bubble?.goTo(i);
    }),
  );

  // ---------- Notifications ----------
  let toastT: number | undefined;
  const say = (html: string) => {
    toast.innerHTML = html;
    toast.classList.remove('is-on');
    void toast.offsetWidth;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = window.setTimeout(() => toast.classList.remove('is-on'), 2200);
  };

  // ---------- Mini-carte ----------
  const drawMap = () => {
    if (!bubble) return;
    const S = map.width;
    const st = bubble.state();
    const toPx = (v: number) => (v / MAP_R / 2 + 0.5) * S;
    mctx.clearRect(0, 0, S, S);
    mctx.drawImage(mapBase, 0, 0, S, S);
    st.gates.forEach((g) => {
      mctx.strokeStyle = g.done ? 'rgba(18,18,17,.35)' : '#1f4fd8';
      mctx.lineWidth = 1.5;
      mctx.beginPath();
      mctx.arc(toPx(g.x), toPx(g.z), 2.5, 0, Math.PI * 2);
      mctx.stroke();
    });
    st.stations.forEach((p) => {
      mctx.fillStyle = p.visited ? '#121211' : '#1f4fd8';
      mctx.beginPath();
      mctx.arc(toPx(p.x), toPx(p.z), p.visited ? 3.5 : 5, 0, Math.PI * 2);
      mctx.fill();
    });
    mctx.save();
    mctx.translate(toPx(st.x), toPx(st.z));
    mctx.rotate(-st.yaw);
    mctx.fillStyle = '#ff3b30';
    mctx.beginPath();
    mctx.moveTo(0, -7);
    mctx.lineTo(5, 5);
    mctx.lineTo(0, 2.5);
    mctx.lineTo(-5, 5);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
    osd.textContent = `ALT ${Math.round(st.alt * 10)} m · ${Math.round(st.speed * 6)} km/h`;
  };

  // ---------- Séquences ----------
  const setCap = (i: number) => caps.forEach((c, j) => c.classList.toggle('is-on', j === i));

  const enterBubble = () => {
    if (!bubble) {
      bubble = createBubble(renderer, defs, { video: root.dataset.video!, poster: root.dataset.poster! });
      bubble.resize(root.clientWidth, root.clientHeight);
      mapBase.width = mapBase.height = 160;
      drawMapBase(mapBase.getContext('2d')!, 160);
      gatesEl.textContent = `0/${bubble.gateCount}`;
    } else {
      bubble.replayIntro();
    }
    mode = 'play';
    root.classList.add('is-playing');
    setCap(-1);
    canvas.focus({ preventScroll: true });
  };

  const start = () => {
    if (mode !== 'orbit') return;
    lenis?.stop();
    lenis?.scrollTo(root, { immediate: true });
    window.scrollTo(0, root.offsetTop);
    document.documentElement.classList.add('game-lock');
    root.classList.add('is-flying');
    mode = 'descent';
    if (reduced) {
      enterBubble();
      return;
    }
    const tl = gsap.timeline();
    tl.to(orbit, { dist: 2600, h: 2400, az: 52, duration: 2.6, ease: 'power2.inOut' })
      .call(() => setCap(0), [], 0.2)
      .call(() => setCap(1), [], 2.3)
      .to(orbit, { dist: 120, h: 900, duration: 2.4, ease: 'power3.in' }, 2.6)
      .call(() => setCap(2), [], 3.6)
      .fromTo(wipe, { scale: 0, opacity: 1 }, { scale: 1, duration: 0.9, ease: 'power3.in' }, 4.3)
      .call(enterBubble, [], 5.2)
      .to(wipe, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 5.3);
  };

  const exit = () => {
    if (mode === 'orbit') return;
    gsap.killTweensOf(orbit);
    gsap.set(wipe, { opacity: 0, scale: 0 });
    mode = 'orbit';
    Object.assign(orbit, { dist: 9000, h: 4200 });
    keys.clear();
    releaseStick();
    touch.lift = 0;
    showPanel(-1);
    setCap(-1);
    root.classList.remove('is-playing', 'is-flying');
    document.documentElement.classList.remove('game-lock');
    lenis?.start();
    startBtn.focus({ preventScroll: true });
  };

  startBtn.addEventListener('click', start);
  exitBtn.addEventListener('click', exit);
  root.querySelectorAll('[data-game-close]').forEach((b) => b.addEventListener('click', exit));

  // ---------- Boucle ----------
  let last = performance.now();
  let compassTick = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (mode === 'play' && bubble) {
      readInput();
      const ev = bubble.step(dt, now / 1000, input);
      showPanel(ev.current);
      if (ev.discovered >= 0) {
        const d = defs[ev.discovered];
        say(`<b>Étape découverte</b> ${d.year} · ${d.label}`);
      }
      if (ev.gate >= 0) {
        const n = bubble.gatesDone();
        gatesEl.textContent = `${n}/${bubble.gateCount}`;
        say(n === bubble.gateCount ? '<b>Tous les anneaux !</b> Joli pilotage.' : `<b>Anneau</b> ${n}/${bubble.gateCount}`);
      }
      bubble.render();
      if (compassTick % 3 === 0) drawMap();
      if (++compassTick % 6 === 0) {
        const n = bubble.visitedCount();
        count.textContent = `${n}/${bubble.count}`;
        const c = bubble.compass();
        if (c) arrow.style.transform = `rotate(${c.angle}rad)`;
        root.classList.toggle('is-done', !c);
        done.hidden = !!c;
      }
      return;
    }
    if (!visible || document.hidden) return;
    if (mode === 'orbit' && !reduced) orbit.az += dt * 1.6;
    sky.setPose(orbitPose(orbit.dist, orbit.h, orbit.az));
    sky.render();
  });
}
