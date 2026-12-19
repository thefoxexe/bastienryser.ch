/**
 * La bulle : une vallée-maquette où l'on pilote un drone.
 * Chaque étape de la vie de Bastien est une maquette posée dans la plaine ;
 * en volant au-dessus, on ouvre son histoire. Des anneaux balisent les routes.
 */
import * as THREE from 'three';
import {
  C,
  mat,
  stationSion,
  stationDessin,
  stationTerrain,
  stationDrone,
  stationChantier,
  stationHepia,
  stationProjets,
  stationPont,
} from './stations';
import { buildWorld, heightAt, riverZ, WORLD } from './world';
import { loadDrone, rigDrone } from '../drone/model';

export type Input = { fwd: number; turn: number; lift: number; boost: boolean };
export type Station = { name: string; year: string; label: string };
export type StepEvents = { current: number; discovered: number; gate: number };

const RING_R = 34;
const TRIGGER = 8;
const ALT_MAX = 36;

function makeLabel(text: string, sub: string) {
  const c = document.createElement('canvas');
  const s = 2;
  c.width = 512 * s;
  c.height = 160 * s;
  const g = c.getContext('2d')!;
  g.scale(s, s);
  g.fillStyle = 'rgba(255,255,255,0.96)';
  g.beginPath();
  g.roundRect(8, 8, 496, 144, 72);
  g.fill();
  g.strokeStyle = 'rgba(18,18,17,0.15)';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#1f4fd8';
  g.font = '600 44px "Inter Tight Variable", Helvetica, Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 256, 78);
  g.fillStyle = '#5b5b56';
  g.font = '500 32px "Inter Tight Variable", Helvetica, Arial, sans-serif';
  g.fillText(sub, 256, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(6.4, 2, 1);
  sp.renderOrder = 10;
  return sp;
}

/** Le drone du joueur : un quadricoptère détaillé (hélices, LED, nacelle, patins). */
function makeDrone() {
  const d = new THREE.Group();
  const frame = new THREE.Group();
  d.add(frame);
  const carbon = new THREE.MeshStandardMaterial({ color: 0x232322, roughness: 0.45, metalness: 0.3 });
  const shell = new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.35, metalness: 0.05 });
  // Fuselage
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 16), shell);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1, 1, 0.62);
  frame.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 1.3), mat.blue);
  stripe.position.y = 0.27;
  frame.add(stripe);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 1.1), carbon);
  belly.position.y = -0.2;
  frame.add(belly);
  // Bras, moteurs, hélices
  const props: THREE.Group[] = [];
  const blur = new THREE.MeshBasicMaterial({ color: 0x1a1a19, transparent: true, opacity: 0.12, depthWrite: false });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? 1 : -1;
    const sz = i < 2 ? -1 : 1;
    const a = Math.atan2(sz, sx);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.16), carbon);
    arm.position.set(sx * 0.62, 0.05, sz * 0.62);
    arm.rotation.y = -a;
    frame.add(arm);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 16), carbon);
    motor.position.set(sx * 1.15, 0.14, sz * 1.15);
    frame.add(motor);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.03, 6, 32), shell);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(sx * 1.15, 0.24, sz * 1.15);
    frame.add(guard);
    const prop = new THREE.Group();
    for (let b = 0; b < 2; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.02, 0.12), bladeMat);
      blade.rotation.y = b * Math.PI;
      blade.rotation.x = 0.15;
      blade.position.x = 0;
      prop.add(blade);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), blur);
    disc.rotation.x = -Math.PI / 2;
    prop.add(disc);
    prop.position.set(sx * 1.15, 0.29, sz * 1.15);
    frame.add(prop);
    props.push(prop);
    // Patins
    if (i < 2) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), carbon);
      leg.position.set(sx * 0.35, -0.45, 0);
      frame.add(leg);
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8), carbon);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx * 0.35, -0.68, 0);
      frame.add(skid);
    }
  }
  // Nacelle caméra (avant = -Z)
  const gimbal = new THREE.Group();
  gimbal.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.32), carbon));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x1f4fd8, roughness: 0.1, metalness: 0.6 }));
  lens.rotation.x = Math.PI / 2;
  lens.position.z = -0.18;
  gimbal.add(lens);
  gimbal.position.set(0, -0.32, -0.62);
  frame.add(gimbal);
  // LED : blanches à l'avant, rouges à l'arrière (clignotent)
  const ledW = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ledR = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const leds: THREE.Mesh[] = [];
  for (const [x, z, m] of [
    [-1.15, -1.15, ledW],
    [1.15, -1.15, ledW],
    [-1.15, 1.15, ledR],
    [1.15, 1.15, ledR],
  ] as [number, number, THREE.Material][]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), m);
    l.position.set(x, 0.0, z);
    frame.add(l);
    leds.push(l);
  }
  frame.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true;
  });
  // Ombre de contact et souffle au sol
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  const wash = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.7, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
  );
  wash.rotation.x = -Math.PI / 2;
  return { d, frame, props, leds, shadow, wash, gimbal };
}

/** Anneau à traverser. */
function makeGate() {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({ color: C.blue, roughness: 0.35, metalness: 0.2, emissive: C.blue, emissiveIntensity: 0.25 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.13, 12, 56), ringMat);
  g.add(ring);
  // Petites balises sur l'anneau
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.36), mat.white);
    b.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0);
    b.rotation.z = a;
    g.add(b);
  }
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(2.45, 48),
    new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false }),
  );
  g.add(inner);
  ring.castShadow = true;
  return { g, ringMat, inner };
}

/** Écran vertical qui diffuse la vidéo FPV. */
function makeScreen(src: string, poster: string) {
  const video = document.createElement('video');
  video.src = src;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'none';
  video.setAttribute('aria-hidden', 'true');
  const posterTex = new THREE.TextureLoader().load(poster);
  posterTex.colorSpace = THREE.SRGBColorSpace;
  const vtex = new THREE.VideoTexture(video);
  vtex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshBasicMaterial({ map: posterTex, toneMapped: false });
  const g = new THREE.Group();
  const W = 4.6;
  const H = (W * 16) / 9;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, H + 0.5, 0.35), mat.ink);
  frame.castShadow = true;
  g.add(frame);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), face);
  screen.position.z = 0.18;
  g.add(screen);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3, 0.25), mat.ink);
    leg.position.set(s * 1.4, -H / 2 - 1.5, -0.1);
    g.add(leg);
  }
  // Bandeau « REC »
  const tag = document.createElement('canvas');
  tag.width = 512;
  tag.height = 96;
  const tg = tag.getContext('2d')!;
  tg.fillStyle = '#121211';
  tg.fillRect(0, 0, 512, 96);
  tg.fillStyle = '#ff3b30';
  tg.beginPath();
  tg.arc(48, 48, 16, 0, Math.PI * 2);
  tg.fill();
  tg.fillStyle = '#fff';
  tg.font = '600 40px "Inter Tight Variable", Helvetica, Arial, sans-serif';
  tg.fillText('Vol FPV · Drone Valais Production', 84, 62);
  const tagTex = new THREE.CanvasTexture(tag);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  const tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, ((W + 0.5) * 96) / 512), new THREE.MeshBasicMaterial({ map: tagTex }));
  tagMesh.position.set(0, -H / 2 - 0.55, 0.19);
  g.add(tagMesh);
  let playing = false;
  const setActive = (on: boolean) => {
    if (on && !playing) {
      playing = true;
      video
        .play()
        .then(() => {
          face.map = vtex;
          face.needsUpdate = true;
        })
        .catch(() => (playing = false));
    } else if (!on && playing) {
      playing = false;
      video.pause();
    }
  };
  return { g, setActive, height: H };
}

/** Éclats de confettis quand on découvre une étape ou traverse un anneau. */
function makeBursts(scene: THREE.Scene) {
  const N = 160;
  const geo = new THREE.BoxGeometry(0.18, 0.04, 0.12);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: false }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colors = [new THREE.Color(C.blue), new THREE.Color(C.ink), new THREE.Color(0xffffff), new THREE.Color(0x8fb0ff)];
  const parts = Array.from({ length: N }, (_, i) => {
    mesh.setColorAt(i, colors[i % colors.length]);
    return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0 };
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const zero = new THREE.Vector3(0, 0, 0);
  let next = 0;
  const burst = (at: THREE.Vector3, n = 50, power = 9) => {
    for (let k = 0; k < n; k++) {
      const pt = parts[next];
      next = (next + 1) % N;
      pt.p.copy(at);
      pt.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.9 + 2, (Math.random() - 0.5) * power);
      pt.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      pt.life = 1.6 + Math.random() * 0.8;
    }
  };
  const update = (dt: number) => {
    parts.forEach((pt, i) => {
      if (pt.life > 0) {
        pt.life -= dt;
        pt.v.y -= 12 * dt;
        pt.v.multiplyScalar(Math.exp(-dt * 1.2));
        pt.p.addScaledVector(pt.v, dt);
        pt.r.x += dt * 8;
        pt.r.y += dt * 5;
        q.setFromEuler(pt.r);
        m4.compose(pt.p, q, pt.life > 0 ? one : zero);
      } else m4.compose(pt.p, q, zero);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { burst, update };
}

export function createBubble(renderer: THREE.WebGLRenderer, defs: Station[], media: { video: string; poster: string }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf4f4f1, 70, 190);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  let baseFov = 50;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6cc, 1.6));
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  // Disposition des étapes
  const positions = defs.map((_, i) =>
    i === 0
      ? new THREE.Vector3(0, 0, 0)
      : new THREE.Vector3(Math.cos(((i - 1) / 7) * Math.PI * 2 - Math.PI / 2) * RING_R, 0, Math.sin(((i - 1) / 7) * Math.PI * 2 - Math.PI / 2) * RING_R),
  );

  const world = buildWorld(positions);
  scene.add(world.sky, world.group);

  const builders = [stationSion, stationDessin, stationTerrain, stationDrone, stationChantier, stationHepia, stationProjets, stationPont];
  const stations = builders.map((b, i) => {
    const s = b();
    const pos = positions[i];
    s.g.position.copy(pos);
    if (i > 0) s.g.lookAt(0, 0, 0);
    s.g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).castShadow = true;
        (o as THREE.Mesh).receiveShadow = true;
      }
    });
    scene.add(s.g);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(TRIGGER - 0.25, TRIGGER, 96),
      new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos).setY(0.08);
    scene.add(ring);
    // Faisceau vertical qui signale une étape pas encore vue
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 40, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    );
    beam.position.copy(pos).setY(20);
    scene.add(beam);
    const label = makeLabel(defs[i]?.year ?? '', defs[i]?.label ?? '');
    label.position.copy(pos).setY(9.5);
    scene.add(label);
    return { ...s, pos, ring, beam, label, visited: false };
  });

  // Écran vidéo derrière l'étape « Drone »
  const screen = makeScreen(media.video, media.poster);
  const sp = positions[3].clone();
  const out = sp.clone().setY(0).normalize();
  const side = new THREE.Vector3(-out.z, 0, out.x);
  screen.g.position.copy(sp).addScaledVector(out, 4).addScaledVector(side, 9.5).setY(screen.height / 2 + 3);
  screen.g.lookAt(0, screen.g.position.y, 0);
  scene.add(screen.g);

  // Anneaux le long des routes
  const gates = world.loop.map((cv, i) => {
    const t = 0.5;
    const p = cv.getPoint(t);
    const tg = cv.getTangent(t);
    const gt = makeGate();
    gt.g.position.set(p.x, 4 + (i % 3) * 2.2, p.z);
    gt.g.lookAt(gt.g.position.clone().add(tg));
    scene.add(gt.g);
    return { ...gt, pos: gt.g.position.clone(), normal: tg.clone().setY(0).normalize(), done: false, spin: 0 };
  });

  const drone = makeDrone();
  // Le drone modélisé dans Blender remplace la version simplifiée dès qu'il est chargé
  let realSpin: ((dt: number, speed?: number) => void) | null = null;
  loadDrone()
    .then((src) => {
      const r = rigDrone(src);
      r.model.scale.setScalar(0.72);
      drone.frame.clear();
      drone.frame.add(r.model);
      drone.gimbal = r.gimbal as THREE.Group;
      drone.props.length = 0;
      drone.leds.length = 0;
      realSpin = r.spin;
    })
    .catch(() => {});
  scene.add(drone.d, drone.shadow, drone.wash);
  const bursts = makeBursts(scene);

  // État de vol
  const pos = new THREE.Vector3(0, 7, 20);
  const prev = pos.clone();
  const vel = new THREE.Vector3();
  let yaw = 0; // 0 = vers -Z (le centre)
  let vy = 0;
  const camPos = new THREE.Vector3(0, 70, 120);
  const camLook = new THREE.Vector3();
  let intro = 0; // 0 → 1 : plongée de la caméra à l'entrée

  const resize = (w: number, h: number) => {
    camera.aspect = w / h;
    baseFov = w < 700 ? 64 : 52;
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
  };

  let current = -1;
  const fwdV = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const local = new THREE.Vector3();

  const step = (dt: number, time: number, input: Input): StepEvents => {
    dt = Math.min(dt, 0.05);
    const ev: StepEvents = { current: -1, discovered: -1, gate: -1 };
    prev.copy(pos);
    yaw -= input.turn * 2.1 * dt;
    fwdV.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    const thrust = (input.boost ? 38 : 24) * input.fwd;
    vel.addScaledVector(fwdV, thrust * dt);
    vel.multiplyScalar(Math.exp(-dt * 1.7));
    vy += input.lift * 20 * dt;
    vy *= Math.exp(-dt * 3);
    pos.addScaledVector(vel, dt);
    pos.y += vy * dt;
    // Relief : on ne traverse pas les montagnes
    const ground = Math.max(0, heightAt(pos.x, pos.z));
    if (pos.y < ground + 1.6) {
      pos.y = ground + 1.6;
      vy = Math.max(vy, 0);
    }
    pos.y = Math.min(pos.y, ALT_MAX);
    const r = Math.hypot(pos.x, pos.z);
    const lim = WORLD.edge - 6;
    if (r > lim) {
      pos.x *= lim / r;
      pos.z *= lim / r;
      vel.multiplyScalar(0.5);
    }

    // Pose du drone
    drone.d.position.copy(pos);
    drone.d.position.y += Math.sin(time * 2.2) * 0.07;
    drone.d.rotation.y = yaw;
    const localFwd = vel.dot(fwdV);
    drone.frame.rotation.x = THREE.MathUtils.lerp(drone.frame.rotation.x, -localFwd * 0.022, 0.12);
    drone.frame.rotation.z = THREE.MathUtils.lerp(drone.frame.rotation.z, -input.turn * 0.3, 0.1);
    drone.gimbal.rotation.x = -drone.frame.rotation.x;
    const spin = 0.9 + Math.abs(input.fwd) * 0.4 + Math.abs(input.lift) * 0.3;
    if (realSpin) realSpin(dt, 0.8 + Math.min(0.2, Math.abs(input.fwd) * 0.2));
    else drone.props.forEach((p, i) => (p.rotation.y += (i % 2 ? 1 : -1) * spin));
    const blink = Math.sin(time * 6) > 0.4;
    if (drone.leds.length) drone.leds[2].visible = drone.leds[3].visible = blink;
    drone.shadow.position.set(pos.x, ground + 0.06, pos.z);
    const alt = pos.y - ground;
    const sh = THREE.MathUtils.clamp(1 - alt / 26, 0.2, 1);
    drone.shadow.scale.setScalar(0.6 + (1 - sh) * 0.9);
    (drone.shadow.material as THREE.MeshBasicMaterial).opacity = 0.18 * sh;
    // Souffle des hélices près du sol
    drone.wash.position.set(pos.x, ground + 0.08, pos.z);
    const wk = (time * 1.6) % 1;
    drone.wash.scale.setScalar(1 + wk * 2.2);
    (drone.wash.material as THREE.MeshBasicMaterial).opacity = (1 - wk) * 0.7 * THREE.MathUtils.clamp(1 - (alt - 1.6) / 3, 0, 1);

    // Caméra de poursuite (+ plongée d'entrée)
    const speed = vel.length();
    tmp.copy(pos).addScaledVector(fwdV, -11 - speed * 0.12).add(tmp2.set(0, 5 + alt * 0.18, 0));
    const camGround = Math.max(0, heightAt(tmp.x, tmp.z)) + 1.2;
    if (tmp.y < camGround) tmp.y = camGround;
    if (intro < 1) {
      intro = Math.min(1, intro + dt / 2.8);
      const k = 1 - Math.pow(1 - intro, 3);
      camPos.lerpVectors(tmp2.set(0, 85, 55), tmp, k);
    } else camPos.lerp(tmp, 1 - Math.exp(-dt * 3.2));
    camera.position.copy(camPos);
    tmp.copy(pos).addScaledVector(fwdV, 5).add(tmp2.set(0, 0.5, 0));
    camLook.lerp(tmp, intro < 1 ? 1 : 1 - Math.exp(-dt * 6));
    camera.lookAt(camLook);
    const fov = baseFov + Math.min(speed, 14) * 0.6;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    }
    sun.position.copy(pos).add(tmp2.set(-22, 40, 24));
    sun.target.position.copy(pos);

    world.update(time);
    bursts.update(dt);

    // Écran vidéo : lecture quand on s'approche
    screen.setActive(pos.distanceTo(screen.g.position) < 34);

    // Anneaux
    gates.forEach((g, i) => {
      g.g.rotation.z += dt * (g.done ? 0.2 : 0.6);
      if (g.done) {
        g.spin = Math.max(0, g.spin - dt);
        const s = 1 + g.spin * 0.6;
        g.g.scale.setScalar(s);
        return;
      }
      g.ringMat.emissiveIntensity = 0.25 + Math.sin(time * 4 + i) * 0.2;
      const a = local.copy(prev).sub(g.pos).dot(g.normal);
      const b = local.copy(pos).sub(g.pos).dot(g.normal);
      if (Math.sign(a) !== Math.sign(b) || Math.abs(b) < 0.05) {
        const lateral = local.copy(pos).sub(g.pos).addScaledVector(g.normal, -b).length();
        if (lateral < 2.7) {
          g.done = true;
          g.spin = 1;
          g.ringMat.color.set(C.ink);
          g.ringMat.emissiveIntensity = 0;
          (g.inner.material as THREE.MeshBasicMaterial).opacity = 0;
          bursts.burst(g.pos, 36, 8);
          ev.gate = i;
        }
      }
    });

    // Étapes
    let near = -1;
    stations.forEach((s, i) => {
      const d = Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z);
      s.update(time, THREE.MathUtils.clamp(-1 + (1 - d / 26) * 1.2, -1, 0.4));
      s.label.position.y = 9.5 + Math.sin(time * 1.5 + i) * 0.25;
      (s.label.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp((d - 6) / 8, 0, 1);
      const pulse = s.visited ? 0.35 : 0.55 + Math.sin(time * 3 + i) * 0.3;
      (s.ring.material as THREE.MeshBasicMaterial).opacity = pulse;
      (s.beam.material as THREE.MeshBasicMaterial).opacity = s.visited ? 0 : 0.08 + Math.sin(time * 2 + i) * 0.04;
      if (d < TRIGGER) near = i;
    });
    if (near === -1 && current !== -1) {
      const s = stations[current];
      if (Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z) < TRIGGER + 3) near = current;
    }
    if (near !== current) {
      current = near;
      if (near >= 0 && !stations[near].visited) {
        stations[near].visited = true;
        (stations[near].ring.material as THREE.MeshBasicMaterial).color.set(C.ink);
        bursts.burst(tmp.copy(stations[near].pos).setY(6), 70, 11);
        ev.discovered = near;
      }
    }
    ev.current = current;
    return ev;
  };

  /** Étape non visitée la plus proche, angle relatif au cap du drone. */
  const compass = () => {
    let best = -1;
    let bd = Infinity;
    stations.forEach((s, i) => {
      if (s.visited) return;
      const d = s.pos.distanceTo(pos);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best < 0) return null;
    const t = stations[best].pos;
    const ang = Math.atan2(t.x - pos.x, t.z - pos.z);
    const head = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
    return { angle: head - ang, index: best, dist: bd };
  };

  const goTo = (i: number) => {
    const s = stations[i];
    const dir = s.pos.clone().setY(0);
    if (dir.lengthSq() < 1) dir.set(0, 0, 1);
    dir.normalize();
    pos.copy(s.pos).addScaledVector(dir, -6.5).setY(7);
    prev.copy(pos);
    vel.set(0, 0, 0);
    yaw = Math.atan2(-dir.x, -dir.z);
    intro = 1;
  };

  const state = () => ({
    x: pos.x,
    z: pos.z,
    yaw,
    alt: pos.y - Math.max(0, heightAt(pos.x, pos.z)),
    speed: vel.length(),
    stations: stations.map((s) => ({ x: s.pos.x, z: s.pos.z, visited: s.visited })),
    gates: gates.map((g) => ({ x: g.pos.x, z: g.pos.z, done: g.done })),
  });

  const render = () => renderer.render(scene, camera);

  return {
    scene,
    camera,
    resize,
    step,
    render,
    compass,
    goTo,
    state,
    count: stations.length,
    gateCount: gates.length,
    visitedCount: () => stations.filter((s) => s.visited).length,
    gatesDone: () => gates.filter((g) => g.done).length,
    replayIntro: () => (intro = 0),
  };
}

/** Pour la mini-carte : le relief et le Rhône, dessinés une fois. */
export function drawMapBase(ctx: CanvasRenderingContext2D, size: number) {
  const R = WORLD.edge;
  const img = ctx.createImageData(size, size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size - 0.5) * 2 * R;
      const z = ((j + 0.5) / size - 0.5) * 2 * R;
      const k = (j * size + i) * 4;
      if (Math.hypot(x, z) > R) {
        img.data[k + 3] = 0;
        continue;
      }
      const h = heightAt(x, z);
      let c = 242 - Math.min(h, 30) * 2.2;
      const contour = h > 0.3 && Math.abs((h / 3.6) % 1) < 0.12;
      if (contour) c -= 22;
      const river = Math.abs(z - riverZ(x)) < 1.8;
      img.data[k] = river ? 120 : c;
      img.data[k + 1] = river ? 170 : c;
      img.data[k + 2] = river ? 225 : c - 6;
      img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}
export const MAP_R = WORLD.edge;
