/**
 * Le drone qui se balade au fil du défilement.
 * Chaque section porte une position : data-fly="x y taille cap inclinaison [opacité]"
 * (x, y en fraction de l'écran ; data-fly-m pour les écrans étroits).
 * Entre deux sections, il vole de l'une à l'autre : il s'incline dans les virages,
 * plonge le nez dans la direction du vol et la nacelle suit.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadDrone, rigDrone } from './model';

type Key = { at: number; x: number; y: number; s: number; yaw: number; pitch: number; o: number };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function initFlyer() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-fly]')];
  if (!els.length) return;
  const source = await loadDrone();

  const canvas = document.createElement('canvas');
  canvas.className = 'flyer';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 6, 5);
  const rim = new THREE.DirectionalLight(0xbcd0ff, 1.6);
  rim.position.set(-5, 2, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x8a8a84, 0.6));

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 20);

  const rig = rigDrone(source);
  const outer = new THREE.Group();
  const tilt = new THREE.Group();
  const yawG = new THREE.Group();
  yawG.add(rig.model);
  tilt.add(yawG);
  outer.add(tilt);
  scene.add(outer);

  // ---------- Positions clés ----------
  let keys: Key[] = [];
  let narrow = false;
  let visH = 1;
  let visW = 1;
  const parse = (el: HTMLElement): Key => {
    const raw = (narrow && el.dataset.flyM) || el.dataset.fly || '';
    const [x, y, s, yaw, pitch, o] = raw.split(/\s+/).map(Number);
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { at: top < 10 ? 0 : top - innerHeight * 0.35, x, y, s, yaw, pitch, o: Number.isFinite(o) ? o : 1 };
  };
  const layout = () => {
    const w = innerWidth;
    const h = innerHeight;
    narrow = w < 900;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    keys = els.map(parse).sort((a, b) => a.at - b.at);
  };
  layout();
  addEventListener('resize', layout);
  new ResizeObserver(() => layout()).observe(document.body);

  const target = (y: number) => {
    if (y <= keys[0].at) return { ...keys[0] };
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (y <= b.at) {
        // Il se pose pendant qu'on lit, il vole entre deux sections
        const t = smooth(0.18, 0.82, (y - a.at) / Math.max(1, b.at - a.at));
        const lerp = (k: keyof Key) => a[k] + (b[k] - a[k]) * t;
        // Arc : il prend de la hauteur pendant la traversée
        const arc = Math.sin(t * Math.PI) * 0.12;
        return { at: y, x: lerp('x'), y: lerp('y') - arc, s: lerp('s'), yaw: lerp('yaw'), pitch: lerp('pitch'), o: lerp('o') };
      }
    }
    return { ...keys[keys.length - 1] };
  };

  const cur = target(window.scrollY);
  const vel = { x: 0, y: 0 };
  let last = performance.now();
  let visible = true;
  document.addEventListener('visibilitychange', () => (visible = !document.hidden));

  const root = document.documentElement;
  const game = document.querySelector('[data-game]');

  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!visible) return;
    const hidden = root.classList.contains('game-lock') || !!game?.classList.contains('is-flying');
    canvas.style.visibility = hidden ? 'hidden' : '';
    if (hidden) return;

    const t = target(window.scrollY);
    const k = 1 - Math.exp(-dt * 2.6);
    const px = cur.x;
    const py = cur.y;
    cur.x += (t.x - cur.x) * k;
    cur.y += (t.y - cur.y) * k;
    cur.s += (t.s - cur.s) * k;
    cur.yaw += (t.yaw - cur.yaw) * k;
    cur.pitch += (t.pitch - cur.pitch) * k;
    cur.o += (t.o - cur.o) * k;
    vel.x += ((cur.x - px) / Math.max(dt, 1e-3) - vel.x) * 0.15;
    vel.y += ((cur.y - py) / Math.max(dt, 1e-3) - vel.y) * 0.15;

    const time = now / 1000;
    const base = Math.min(visH, visW * 1.25) * 0.085;
    outer.position.set((cur.x - 0.5) * visW, (0.5 - cur.y) * visH + Math.sin(time * 1.6) * 0.06 * cur.s, 0);
    outer.scale.setScalar(base * cur.s);
    // Inclinaison : roulis dans les virages, nez vers la direction du vol
    tilt.rotation.z = THREE.MathUtils.clamp(-vel.x * 1.6, -0.55, 0.55) + Math.sin(time * 0.9) * 0.02;
    tilt.rotation.x = cur.pitch + THREE.MathUtils.clamp(vel.y * 1.2, -0.4, 0.4);
    yawG.rotation.y = cur.yaw + Math.sin(time * 0.5) * 0.06;
    const speed = Math.min(1, Math.hypot(vel.x, vel.y) * 4);
    rig.gimbal.rotation.x = -0.25 - speed * 0.3 + Math.sin(time * 0.7) * 0.05;
    rig.spin(dt, 0.75 + speed * 0.25);
    canvas.style.opacity = String(Math.max(0, Math.min(1, cur.o)));
    renderer.render(scene, camera);
  });
}
