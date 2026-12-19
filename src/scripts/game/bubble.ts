/**
 * La bulle : un monde-maquette où l'on pilote un drone.
 * Chaque étape de la vie de Bastien est une maquette posée sur la table ;
 * en volant au-dessus, on ouvre son histoire.
 */
import * as THREE from 'three';
import {
  C,
  mat,
  box,
  at,
  stationSion,
  stationDessin,
  stationTerrain,
  stationDrone,
  stationChantier,
  stationHepia,
  stationProjets,
  stationPont,
} from './stations';

export type Input = { fwd: number; turn: number; lift: number; boost: boolean };

const WORLD_R = 60;
const RING_R = 34;
const TRIGGER = 8;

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

function makeDrone() {
  const d = new THREE.Group();
  const frame = new THREE.Group();
  d.add(frame);
  const body = box(1.1, 0.32, 1.1, mat.ink);
  frame.add(body);
  frame.add(at(box(0.5, 0.18, 0.7, mat.blue), 0, 0.22, 0));
  const rotors: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const arm = box(1.6, 0.1, 0.12, mat.ink);
    arm.rotation.y = a;
    arm.position.set(Math.cos(a) * 0.75, 0, -Math.sin(a) * 0.75);
    frame.add(arm);
    const motor = box(0.22, 0.2, 0.22, mat.ink);
    motor.position.set(Math.cos(a) * 1.45, 0.08, -Math.sin(a) * 1.45);
    frame.add(motor);
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.02, 32),
      new THREE.MeshStandardMaterial({ color: C.blue, transparent: true, opacity: 0.3 }),
    );
    rotor.position.set(Math.cos(a) * 1.45, 0.2, -Math.sin(a) * 1.45);
    frame.add(rotor);
    rotors.push(rotor);
  }
  // nacelle caméra (vers l'avant = -Z)
  frame.add(at(box(0.32, 0.32, 0.32, mat.white), 0, -0.3, -0.45));
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0x3cff7a }));
  frame.add(at(led, 0, 0.05, -0.58));
  // ombre portée « contact » au sol
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  return { d, frame, rotors, shadow };
}

export type Station = { name: string; year: string; label: string };

export function createBubble(renderer: THREE.WebGLRenderer, defs: Station[]) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.paper);
  scene.fog = new THREE.Fog(C.paper, 55, 140);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6cc, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // Table / sol de la maquette
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(WORLD_R, WORLD_R, 1.2, 128), mat.model);
  ground.position.y = -1.2;
  ground.receiveShadow = true;
  scene.add(ground);
  // Quadrillage limité au disque
  const gridPts: THREE.Vector3[] = [];
  for (let v = -WORLD_R + 4; v <= WORLD_R - 4; v += 4) {
    const h = Math.sqrt(WORLD_R * WORLD_R - v * v) - 1;
    gridPts.push(new THREE.Vector3(v, -0.59, -h), new THREE.Vector3(v, -0.59, h));
    gridPts.push(new THREE.Vector3(-h, -0.59, v), new THREE.Vector3(h, -0.59, v));
  }
  scene.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(gridPts),
      new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.06 }),
    ),
  );

  const builders = [stationSion, stationDessin, stationTerrain, stationDrone, stationChantier, stationHepia, stationProjets, stationPont];
  const stations = builders.map((b, i) => {
    const s = b();
    const pos =
      i === 0
        ? new THREE.Vector3(0, 0, 0)
        : new THREE.Vector3(Math.cos(((i - 1) / 7) * Math.PI * 2 - Math.PI / 2) * RING_R, 0, Math.sin(((i - 1) / 7) * Math.PI * 2 - Math.PI / 2) * RING_R);
    s.g.position.copy(pos);
    s.g.lookAt(0, 0, 0);
    if (i === 0) s.g.rotation.y = 0;
    s.g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).castShadow = true;
        (o as THREE.Mesh).receiveShadow = true;
      }
    });
    scene.add(s.g);
    // Anneau de déclenchement
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(TRIGGER - 0.25, TRIGGER, 96),
      new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos).setY(-0.57);
    scene.add(ring);
    const label = makeLabel(defs[i]?.year ?? '', defs[i]?.label ?? '');
    label.position.copy(pos).setY(9.5);
    scene.add(label);
    // Tracé pointillé depuis le centre
    if (i > 0) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.58, 0), pos.clone().setY(-0.58)]),
        new THREE.LineDashedMaterial({ color: C.blue, dashSize: 0.6, gapSize: 0.6, transparent: true, opacity: 0.6 }),
      );
      line.computeLineDistances();
      scene.add(line);
    }
    return { ...s, pos, ring, label, visited: false };
  });

  const drone = makeDrone();
  scene.add(drone.d, drone.shadow);

  // État de vol
  const pos = new THREE.Vector3(0, 6, 16);
  const vel = new THREE.Vector3();
  let yaw = 0; // 0 = vers -Z (le centre)
  let vy = 0;
  const camPos = new THREE.Vector3(0, 14, 34);
  const camLook = new THREE.Vector3();

  const resize = (w: number, h: number) => {
    camera.aspect = w / h;
    camera.fov = w < 700 ? 62 : 50;
    camera.updateProjectionMatrix();
  };

  let current = -1;
  const fwdV = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  /** Avance la simulation. Renvoie l'étape survolée (ou -1). */
  const step = (dt: number, time: number, input: Input) => {
    dt = Math.min(dt, 0.05);
    yaw -= input.turn * 2.1 * dt;
    fwdV.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    const thrust = (input.boost ? 34 : 22) * input.fwd;
    vel.addScaledVector(fwdV, thrust * dt);
    vel.multiplyScalar(Math.exp(-dt * 1.8));
    vy += input.lift * 18 * dt;
    vy *= Math.exp(-dt * 3);
    pos.addScaledVector(vel, dt);
    pos.y += vy * dt;
    pos.y = THREE.MathUtils.clamp(pos.y, 1.6, 22);
    // Bord du monde : retour en douceur
    const r = Math.hypot(pos.x, pos.z);
    if (r > WORLD_R - 4) {
      const k = (WORLD_R - 4) / r;
      pos.x *= k;
      pos.z *= k;
      vel.multiplyScalar(0.6);
    }

    // Pose du drone : inclinaison selon le mouvement
    drone.d.position.copy(pos);
    drone.d.position.y += Math.sin(time * 2.2) * 0.08;
    drone.d.rotation.y = yaw;
    const localFwd = vel.dot(fwdV);
    drone.frame.rotation.x = THREE.MathUtils.lerp(drone.frame.rotation.x, -localFwd * 0.025, 0.15);
    drone.frame.rotation.z = THREE.MathUtils.lerp(drone.frame.rotation.z, input.turn * 0.28, 0.12);
    drone.rotors.forEach((ro, i) => (ro.rotation.y += (i % 2 ? 1 : -1) * 0.9));
    drone.shadow.position.set(pos.x, -0.56, pos.z);
    const sh = THREE.MathUtils.clamp(1 - pos.y / 26, 0.25, 1);
    drone.shadow.scale.setScalar(0.6 + (1 - sh) * 0.8);
    (drone.shadow.material as THREE.MeshBasicMaterial).opacity = 0.16 * sh;

    // Caméra de poursuite
    tmp.copy(pos).addScaledVector(fwdV, -11).add(new THREE.Vector3(0, 5.5 + pos.y * 0.25, 0));
    camPos.lerp(tmp, 1 - Math.exp(-dt * 3.2));
    camera.position.copy(camPos);
    tmp.copy(pos).addScaledVector(fwdV, 5).add(new THREE.Vector3(0, 0.5, 0));
    camLook.lerp(tmp, 1 - Math.exp(-dt * 6));
    camera.lookAt(camLook);
    sun.position.copy(pos).add(new THREE.Vector3(-14, 30, 16));
    sun.target.position.copy(pos);

    // Étapes
    let near = -1;
    stations.forEach((s, i) => {
      const d = Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z);
      s.update(time, THREE.MathUtils.clamp(-1 + (1 - d / 26) * 1.2, -1, 0.4));
      s.label.position.y = 9.5 + Math.sin(time * 1.5 + i) * 0.25;
      // l'étiquette s'efface quand on arrive dessus (le panneau prend le relais)
      (s.label.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp((d - 6) / 8, 0, 1);
      const pulse = s.visited ? 0.35 : 0.55 + Math.sin(time * 3 + i) * 0.3;
      (s.ring.material as THREE.MeshBasicMaterial).opacity = pulse;
      if (d < TRIGGER) near = i;
    });
    if (near !== current) {
      // hystérésis : on garde l'étape tant qu'on n'est pas sorti du cercle élargi
      if (near === -1 && current !== -1) {
        const s = stations[current];
        if (Math.hypot(pos.x - s.pos.x, pos.z - s.pos.z) < TRIGGER + 3) near = current;
      }
      current = near;
      if (near >= 0 && !stations[near].visited) {
        stations[near].visited = true;
        (stations[near].ring.material as THREE.MeshBasicMaterial).color.set(C.ink);
      }
    }
    return current;
  };

  /** Direction (radians, écran) vers l'étape non visitée la plus proche. */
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
    const ang = Math.atan2(t.x - pos.x, t.z - pos.z); // monde
    const head = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
    return { angle: head - ang, index: best, dist: bd };
  };

  const visitedCount = () => stations.filter((s) => s.visited).length;

  /** Téléporte le drone près d'une étape (clic sur la liste). */
  const goTo = (i: number) => {
    const s = stations[i];
    const dir = s.pos.clone().setY(0);
    if (dir.lengthSq() < 1) dir.set(0, 0, 1);
    dir.normalize();
    pos.copy(s.pos).addScaledVector(dir, 6).setY(6);
    vel.set(0, 0, 0);
    yaw = Math.atan2(dir.x, dir.z);
  };

  const render = () => renderer.render(scene, camera);

  return { scene, camera, resize, step, render, compass, visitedCount, goTo, count: stations.length };
}
