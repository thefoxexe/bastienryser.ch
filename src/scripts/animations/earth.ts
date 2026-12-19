/**
 * Survol 3D de Sion (Google Photorealistic 3D Tiles), piloté par le scroll.
 * Chargé à la demande : three.js + 3d-tiles-renderer ne sont téléchargés que si
 * une clé est configurée, que WebGL fonctionne et que le mouvement est autorisé.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const KEY = import.meta.env.PUBLIC_GOOGLE_MAPS_KEY as string | undefined;
const D = Math.PI / 180;

type Key = { p: number; lat: number; lon: number; h: number; az: number; el: number };

// Du ciel du Valais jusqu'aux collines de Valère et Tourbillon
const PATH: Key[] = [
  { p: 0, lat: 46.2, lon: 7.36, h: 160000, az: 0, el: -89.5 },
  { p: 0.4, lat: 46.12, lon: 7.3, h: 22000, az: 20, el: -55 },
  { p: 0.75, lat: 46.205, lon: 7.335, h: 3500, az: 40, el: -30 },
  { p: 1, lat: 46.2215, lon: 7.3485, h: 1250, az: 42, el: -18 },
];

const smooth = (t: number) => t * t * (3 - 2 * t);

function sample(p: number) {
  let i = 0;
  while (i < PATH.length - 2 && p > PATH[i + 1].p) i++;
  const a = PATH[i];
  const b = PATH[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p))));
  const lerp = (x: number, y: number) => x + (y - x) * t;
  return {
    lat: lerp(a.lat, b.lat),
    lon: lerp(a.lon, b.lon),
    h: Math.exp(lerp(Math.log(a.h), Math.log(b.h))),
    az: lerp(a.az, b.az),
    el: lerp(a.el, b.el),
  };
}

export function earthAvailable() {
  if (!KEY) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    // Pas de rendu logiciel : trop lent, on garde la version statique
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    return !/swiftshader|llvmpipe|software/i.test(name);
  } catch {
    return false;
  }
}

export async function initEarth() {
  const section = document.querySelector<HTMLElement>('[data-earth]');
  if (!section || !earthAvailable()) return;

  const [THREE, tilesLib, { GoogleCloudAuthPlugin, TilesFadePlugin }] = await Promise.all([
    import('three'),
    import('3d-tiles-renderer'),
    import('3d-tiles-renderer/plugins'),
  ]);
  const { TilesRenderer, WGS84_ELLIPSOID } = tilesLib;
  // Exporté par le build mais absent des types
  const CAMERA_FRAME = (tilesLib as unknown as { CAMERA_FRAME: number }).CAMERA_FRAME;

  const stage = section.querySelector<HTMLElement>('[data-earth-stage]')!;
  const canvas = section.querySelector<HTMLCanvasElement>('[data-earth-canvas]')!;
  const attrib = section.querySelector<HTMLElement>('[data-earth-attrib]')!;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0xdfe3e6);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 1e7);

  const tiles = new TilesRenderer();
  tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: KEY!, autoRefreshToken: true }));
  tiles.registerPlugin(new TilesFadePlugin());
  tiles.errorTarget = 14;
  scene.add(tiles.group);
  tiles.setCamera(camera);

  const frame = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const state = { p: 0 };

  const place = () => {
    const s = sample(state.p);
    WGS84_ELLIPSOID.getObjectFrame(s.lat * D, s.lon * D, s.h, s.az * D, s.el * D, 0, frame, CAMERA_FRAME);
    frame.decompose(camera.position, camera.quaternion, scale);
    camera.updateMatrixWorld();
  };

  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    tiles.setResolutionFromRenderer(camera, renderer);
  };

  let failed = false;
  tiles.addEventListener('load-error', () => {
    failed = true;
    section.classList.remove('is-3d');
    stop();
  });

  let lastAttrib = 0;
  const render = () => {
    place();
    tiles.update();
    renderer.render(scene, camera);
    const now = performance.now();
    if (now - lastAttrib > 1000) {
      lastAttrib = now;
      const list = tiles.getAttributions().filter((a: any) => a.type === 'string').map((a: any) => a.value);
      attrib.textContent = list.join(' · ');
    }
  };

  let running = false;
  const start = () => {
    if (running || failed) return;
    running = true;
    gsap.ticker.add(render);
  };
  const stop = () => {
    running = false;
    gsap.ticker.remove(render);
  };

  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(section);
  window.addEventListener('resize', resize);
  resize();
  place();
  section.classList.add('is-3d');
  start();

  // Pilotage : épinglé pendant le survol, légendes enchaînées
  const caps = gsap.utils.toArray<HTMLElement>('[data-earth-cap]', section);
  const intro = section.querySelector<HTMLElement>('[data-earth-intro]');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: stage,
      start: 'top top',
      end: '+=260%',
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      refreshPriority: 1,
    },
  });
  tl.to(state, { p: 1, duration: 1 }, 0);
  if (intro) tl.to(intro, { autoAlpha: 0, y: -30, duration: 0.12 }, 0.04);
  caps.forEach((cap) => {
    const at = Number(cap.dataset.earthCap);
    tl.fromTo(cap, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.06 }, at);
    if (at < 0.9) tl.to(cap, { autoAlpha: 0, y: -24, duration: 0.06 }, at + 0.18);
  });
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}
