/**
 * Les maquettes des étapes (style maquette blanche d'architecte), construites en primitives three.js.
 */
import * as THREE from 'three';
import webalpUrl from '../../assets/logos/webalp.png?url';
import cantiaUrl from '../../assets/logos/cantia.png?url';
import dvpUrl from '../../assets/logos/drone-valais-production.png?url';

export const C = {
  paper: 0xf4f4f1,
  white: 0xf7f6f2,
  model: 0xeceae4,
  ink: 0x1a1a19,
  blue: 0x1f4fd8,
  soft: 0x9a9a94,
};


export const mat = {
  white: new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.92 }),
  model: new THREE.MeshStandardMaterial({ color: C.model, roughness: 0.95 }),
  ink: new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.6 }),
  blue: new THREE.MeshStandardMaterial({ color: C.blue, roughness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xdfe6f5, roughness: 0.2, metalness: 0.1 }),
};
export const lineBlue = new THREE.LineBasicMaterial({ color: C.blue });
const lineInk = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: 0.55 });

export function box(w: number, h: number, d: number, m: THREE.Material = mat.white) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export function cyl(rt: number, rb: number, h: number, m: THREE.Material = mat.white, seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number) {
  o.position.set(x, y, z);
  return o;
}
export function polyline(points: [number, number, number][], m: THREE.LineBasicMaterial = lineInk) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p))), m);
}

/** Socle rond de chaque étape (plaque de maquette). */
export function plinth(r = 6.5) {
  const g = new THREE.Group();
  const base = cyl(r, r, 0.04, mat.model, 64);
  base.position.y = 0.02;
  g.add(base);
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r, 96), new THREE.MeshBasicMaterial({ color: C.soft }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  g.add(ring);
  return g;
}

// ---------------------------------------------------------------------------
// Étapes
// ---------------------------------------------------------------------------

/** 00 · Sion : maquette topographique en couches, Valère et Tourbillon. */
export function stationSion() {
  const g = new THREE.Group();
  g.add(plinth(7));
  const hill = (cx: number, cz: number, r: number, layers: number, top = 0.32) => {
    for (let i = 0; i < layers; i++) {
      const k = 1 - i / layers;
      const s = new THREE.Shape();
      const n = 40;
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * Math.PI * 2;
        const rr = r * k * (1 + 0.12 * Math.sin(a * 3 + i) + 0.06 * Math.cos(a * 5 - i));
        const x = cx + Math.cos(a) * rr;
        const z = cz + Math.sin(a) * rr * 0.75;
        j ? s.lineTo(x, z) : s.moveTo(x, z);
      }
      const geo = new THREE.ExtrudeGeometry(s, { depth: top, bevelEnabled: false });
      geo.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(geo, mat.white);
      m.position.y = (i + 1) * top;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
  };
  hill(-1.6, 0.4, 2.6, 6); // Valère
  hill(1.4, -0.8, 2.2, 7); // Tourbillon
  // Châteaux stylisés
  const valere = new THREE.Group();
  valere.add(at(box(0.9, 0.6, 0.6), 0, 0.3, 0), at(box(0.35, 0.9, 0.35), 0.3, 0.45, 0));
  g.add(at(valere, -1.6, 1.92, 0.4));
  const tourbillon = new THREE.Group();
  tourbillon.add(at(box(0.8, 0.5, 0.5), 0, 0.25, 0), at(cyl(0.18, 0.18, 0.9), -0.3, 0.45, 0));
  g.add(at(tourbillon, 1.4, 2.24, -0.8));
  // Le Rhône
  const rhone = polyline(
    Array.from({ length: 30 }, (_, i) => {
      const x = -6.6 + i * 0.45;
      return [x, 0.01, 3.4 + Math.sin(i * 0.5) * 0.5] as [number, number, number];
    }),
    lineBlue,
  );
  g.add(rhone);
  // Repère « vous êtes ici »
  const pin = new THREE.Group();
  pin.add(at(cyl(0.03, 0.03, 2.2, mat.ink), 0, 1.1, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), mat.blue), 0, 2.3, 0));
  g.add(at(pin, 3.6, 0, 1.8));
  return { g, update: (t: number) => (pin.position.y = Math.sin(t * 2) * 0.12) };
}

/** 01 · Apprentissage : table à dessin et tronçon de route extrudé depuis le profil en travers. */
export function stationDessin() {
  const g = new THREE.Group();
  g.add(plinth());
  // Table à dessin inclinée
  const table = new THREE.Group();
  const top = box(4.2, 0.12, 2.8);
  top.rotation.x = -0.35;
  top.position.y = 2.2;
  const sheet = box(3.6, 0.02, 2.3, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
  sheet.rotation.x = -0.35;
  sheet.position.set(0, 2.29, 0.03);
  table.add(top, sheet);
  for (const [x, z] of [
    [-1.9, -1.1],
    [1.9, -1.1],
    [-1.9, 1.1],
    [1.9, 1.1],
  ])
    table.add(at(box(0.12, 2.1, 0.12), x, 1.05, z));
  // Lignes du plan sur la feuille
  const plan = new THREE.Group();
  plan.add(
    polyline([
      [-1.5, 0, 0.4],
      [-0.8, 0, 0.1],
      [0.8, 0, 0.1],
      [1.5, 0, 0.4],
    ]),
    polyline(
      [
        [0, 0, -0.8],
        [0, 0, 0.9],
      ],
      lineBlue,
    ),
  );
  plan.rotation.x = -0.35;
  plan.position.set(0, 2.31, 0.03);
  table.add(plan);
  g.add(at(table, -2, 0, -1.2));

  // Tronçon de route : le profil en travers extrudé
  const s = new THREE.Shape();
  const P: [number, number][] = [
    [-3.2, 0],
    [-2.2, 0.62],
    [-1.75, 0.8],
    [0, 0.84],
    [1.75, 0.8],
    [2.2, 0.62],
    [3.2, 0],
  ];
  s.moveTo(P[0][0], P[0][1]);
  P.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const road = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 4.5, bevelEnabled: false }), mat.white);
  road.castShadow = road.receiveShadow = true;
  const asphalt = box(3.5, 0.06, 4.5, mat.ink);
  asphalt.position.set(0, 0.85, 2.25);
  const axis = polyline(
    [
      [0, 0.89, 0],
      [0, 0.89, 4.5],
    ],
    lineBlue,
  );
  const roadG = new THREE.Group();
  roadG.add(road, asphalt, axis);
  roadG.scale.set(0.8, 0.8, 0.8);
  roadG.rotation.y = 0.5;
  g.add(at(roadG, 2, 0, -0.4));
  // Crayon
  const pencil = cyl(0.05, 0.05, 1.4, mat.blue, 6);
  pencil.rotation.z = Math.PI / 2;
  pencil.rotation.y = 0.6;
  table.add(at(pencil, 0.6, 2.5, 0.6));
  return { g, update: (_t: number, local: number) => roadG.scale.setZ(0.15 + 0.65 * Math.min(1, Math.max(0, local + 0.6))) };
}

/** 02 · Terrain : station totale sur trépied, piquets d'implantation, visée laser. */
export function stationTerrain() {
  const g = new THREE.Group();
  g.add(plinth());
  const tripod = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const leg = cyl(0.04, 0.04, 2.4, mat.ink, 6);
    const a = (i / 3) * Math.PI * 2;
    leg.position.set(Math.cos(a) * 0.45, 1.1, Math.sin(a) * 0.45);
    leg.rotation.z = Math.cos(a) * 0.22;
    leg.rotation.x = -Math.sin(a) * 0.22;
    tripod.add(leg);
  }
  const head = new THREE.Group();
  head.add(at(box(0.55, 0.5, 0.4, mat.blue), 0, 0.25, 0), at(cyl(0.12, 0.12, 0.5, mat.ink), 0, 0.35, 0.3));
  head.children[1].rotation.x = Math.PI / 2;
  head.position.y = 2.35;
  tripod.add(head);
  g.add(at(tripod, -2.6, 0, 1.2));

  const stakes: THREE.Vector3[] = [
    new THREE.Vector3(0.5, 0, -2.2),
    new THREE.Vector3(3.6, 0, -1.6),
    new THREE.Vector3(3.2, 0, 1.6),
    new THREE.Vector3(0.2, 0, 1.0),
  ];
  const stakeObjs = stakes.map((p) => {
    const s = new THREE.Group();
    s.add(at(box(0.1, 0.8, 0.1), 0, 0.4, 0), at(box(0.13, 0.12, 0.13, mat.blue), 0, 0.82, 0));
    g.add(at(s, p.x, 0, p.z));
    return s;
  });
  // Emprise reliant les piquets
  const outline = polyline(
    [...stakes, stakes[0]].map((p) => [p.x, 0.02, p.z] as [number, number, number]),
    lineBlue,
  );
  g.add(outline);
  // Visée
  const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const beam = new THREE.Line(beamGeo, lineBlue);
  g.add(beam);
  const origin = new THREE.Vector3(-2.6, 2.6, 1.5);
  return {
    g,
    update: (t: number) => {
      const i = Math.floor(t * 0.6) % stakes.length;
      const target = stakes[i].clone().setY(0.85);
      beamGeo.setFromPoints([origin, target]);
      head.rotation.y = Math.atan2(target.x - origin.x, target.z - origin.z) - Math.PI / 2;
      stakeObjs.forEach((s, k) => (s.children[1].scale.setScalar(k === i ? 1.6 : 1)));
    },
  };
}

/** 03 · Drone : quadricoptère en vol stationnaire, cône de prise de vue. */
export function stationDrone() {
  const g = new THREE.Group();
  g.add(plinth());
  // Petit paysage sous le drone
  for (let i = 0; i < 5; i++) {
    const m = cyl(0, 1.2 + i * 0.25, 1.4 + (i % 3) * 0.6, mat.white, 5);
    m.position.set(-3.5 + i * 1.6, 0.7, -2.4 + (i % 2) * 0.8);
    g.add(m);
  }
  const drone = new THREE.Group();
  drone.add(box(0.9, 0.25, 0.9, mat.ink));
  const rotors: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const arm = box(1.3, 0.08, 0.1, mat.ink);
    arm.rotation.y = a;
    arm.position.set(Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6);
    drone.add(arm);
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.02, 32),
      new THREE.MeshStandardMaterial({ color: C.blue, transparent: true, opacity: 0.35 }),
    );
    rotor.position.set(Math.cos(a) * 1.2, 0.15, -Math.sin(a) * 1.2);
    drone.add(rotor);
    rotors.push(rotor);
  }
  const cam = box(0.3, 0.3, 0.3, mat.blue);
  cam.position.y = -0.3;
  drone.add(cam);
  // Cône de vue
  const fr = new THREE.Group();
  const corners: [number, number, number][] = [
    [-2.2, -3.6, -1.6],
    [2.2, -3.6, -1.6],
    [2.2, -3.6, 1.6],
    [-2.2, -3.6, 1.6],
  ];
  corners.forEach((c) => fr.add(polyline([[0, -0.3, 0], c], lineBlue)));
  fr.add(polyline([...corners, corners[0]], lineBlue));
  drone.add(fr);
  g.add(at(drone, 0.5, 4, 0.5));
  return {
    g,
    update: (t: number) => {
      drone.position.y = 4 + Math.sin(t * 1.6) * 0.18;
      drone.rotation.y = Math.sin(t * 0.4) * 0.25;
      rotors.forEach((r) => (r.rotation.y += 0.6));
    },
  };
}

/** 04 · Dessinateur : un chantier, fouille, mur et grue à tour qui pivote. */
export function stationChantier() {
  const g = new THREE.Group();
  g.add(plinth());
  // Bâtiment en cours (dalles)
  const build = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    build.add(at(box(3.2, 0.12, 2.2), 0, 0.12 + i * 0.9, 0));
    for (const [x, z] of [
      [-1.4, -0.9],
      [1.4, -0.9],
      [-1.4, 0.9],
      [1.4, 0.9],
    ])
      if (i < 3) build.add(at(box(0.14, 0.9, 0.14), x, 0.6 + i * 0.9, z));
  }
  g.add(at(build, -1.6, 0, 0.6));
  // Grue à tour
  const crane = new THREE.Group();
  crane.add(at(box(0.35, 6, 0.35, mat.blue), 0, 3, 0));
  const jib = new THREE.Group();
  jib.add(at(box(6.5, 0.22, 0.22, mat.blue), 1.6, 0, 0), at(box(1.2, 0.5, 0.5, mat.ink), -1.6, -0.1, 0));
  const hook = polyline(
    [
      [3.6, 0, 0],
      [3.6, -2.4, 0],
    ],
    lineInk,
  );
  jib.add(hook, at(box(0.6, 0.3, 0.6), 3.6, -2.55, 0));
  jib.position.y = 6.1;
  crane.add(jib);
  crane.scale.setScalar(0.72);
  g.add(at(crane, 2.6, 0, -1.8));
  return { g, update: (t: number) => (jib.rotation.y = Math.sin(t * 0.35) * 0.9 + 0.4) };
}

/** 05 · HEPIA Genève : bâtiment d'école, façade rythmée. */
export function stationHepia() {
  const g = new THREE.Group();
  g.add(plinth());
  const school = new THREE.Group();
  school.add(at(box(6, 2.6, 2.6), 0, 1.3, 0), at(box(2.2, 3.6, 2.2), -2, 1.8, 1.6));
  // Fenêtres
  for (let f = 0; f < 2; f++)
    for (let i = 0; i < 9; i++) school.add(at(box(0.38, 0.6, 0.02, mat.glass), -2.4 + i * 0.6, 0.8 + f * 1.1, 1.31));
  school.add(at(box(6.4, 0.12, 3), 0, 2.66, 0));
  g.add(at(school, 0.6, 0, -0.8));
  // Arbres-maquette
  for (const [x, z] of [
    [-4.4, 2.6],
    [3.8, 2.8],
    [4.6, 1.2],
  ]) {
    g.add(at(cyl(0.05, 0.05, 0.8, mat.ink, 6), x, 0.4, z), at(new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), mat.white), x, 1.2, z));
  }
  return { g, update: () => {} };
}

/** 06 · Projets : trois panneaux avec les logos. */
export function stationProjets() {
  const g = new THREE.Group();
  g.add(plinth());
  const loader = new THREE.TextureLoader();
  const panels: THREE.Group[] = [];
  [webalpUrl, cantiaUrl, dvpUrl].forEach((url, i) => {
    const p = new THREE.Group();
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    p.add(at(box(2.2, 2.2, 0.12), 0, 0, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    face.position.z = 0.07;
    p.add(face);
    p.add(at(box(0.08, 1.2, 0.08, mat.ink), 0, -1.7, -0.02));
    p.position.set(-3 + i * 3, 2.4, Math.abs(i - 1) * 0.8);
    p.rotation.y = (1 - i) * 0.25;
    g.add(p);
    panels.push(p);
  });
  return {
    g,
    update: (t: number) => panels.forEach((p, i) => (p.position.y = 2.4 + Math.sin(t * 1.2 + i) * 0.12)),
  };
}

/** 07 · 2027 : un pont dont le tablier se construit voussoir par voussoir. */
export function stationPont() {
  const g = new THREE.Group();
  g.add(plinth(7));
  // Vallée
  const valley = new THREE.Shape();
  valley.moveTo(-6.5, 0);
  valley.lineTo(-6.5, 2.2);
  valley.lineTo(-4.6, 2.2);
  valley.lineTo(-1.5, 0.2);
  valley.lineTo(1.5, 0.2);
  valley.lineTo(4.6, 2.2);
  valley.lineTo(6.5, 2.2);
  valley.lineTo(6.5, 0);
  valley.closePath();
  const vgeo = new THREE.ExtrudeGeometry(valley, { depth: 3.2, bevelEnabled: false });
  const v = new THREE.Mesh(vgeo, mat.model);
  v.castShadow = v.receiveShadow = true;
  v.position.z = -1.6;
  g.add(v);
  g.add(at(box(0.6, 2.3, 1.2), -1.8, 1.35, 0), at(box(0.6, 2.3, 1.2), 1.8, 1.35, 0));
  const segs: THREE.Mesh[] = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const s = box(9.2 / n - 0.04, 0.3, 1.6, i === 0 || i === n - 1 ? mat.white : mat.white);
    s.position.set(-4.6 + (i + 0.5) * (9.2 / n), 2.65, 0);
    g.add(s);
    segs.push(s);
  }
  return {
    g,
    update: (_t: number, local: number) => {
      // local : -1 (approche) → 0 (au centre) → 1
      const built = Math.min(1, Math.max(0, (local + 0.8) / 0.9));
      segs.forEach((s, i) => {
        const order = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2); // depuis les piles vers le centre
        const k = Math.min(1, Math.max(0, built * 1.4 - (1 - order) * 0.4));
        s.scale.setScalar(Math.max(0.001, k));
        s.visible = k > 0.01;
      });
    },
  };
}

// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Maquettes modélisées dans Blender (tools/blender/stations.py → public/models/stations.glb)
// ---------------------------------------------------------------------------
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { loadDrone, rigDrone } from '../drone/model';

let lib: Promise<THREE.Object3D> | null = null;
export function loadStations() {
  if (!lib) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    lib = loader.loadAsync('/models/stations.glb').then((g) => g.scene);
  }
  return lib;
}

/** Instances d'un objet en plusieurs pièces (une InstancedMesh par pièce), aux positions d'une InstancedMesh existante. */
export function instancesOf(prop: THREE.Object3D, source: THREE.InstancedMesh) {
  const group = new THREE.Group();
  prop.updateMatrixWorld(true);
  const inv = prop.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  prop.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    local.multiplyMatrices(inv, mesh.matrixWorld);
    const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, source.count);
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, m);
      inst.setMatrixAt(i, m.multiply(local));
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    group.add(inst);
  });
  return group;
}

type Live = { g: THREE.Object3D; update: (t: number, local: number) => void };

/** Copie animée de la maquette n° i. */
export function stationFromModel(root: THREE.Object3D, i: number): Live | null {
  const src = root.getObjectByName(`Station_${i}`);
  if (!src) return null;
  const g = src.clone(true);
  g.position.set(0, 0, 0);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      (o as THREE.Mesh).castShadow = true;
      (o as THREE.Mesh).receiveShadow = true;
    }
  });
  const get = (n: string) => g.getObjectByName(n);
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

  switch (i) {
    case 0: {
      const pin = get('Repere');
      return { g, update: (t) => pin && (pin.position.y = Math.sin(t * 2) * 0.12) };
    }
    case 1: {
      const road = get('Route');
      return { g, update: (_t, local) => road && road.scale.setZ(0.12 + 0.88 * clamp01(local + 0.6)) };
    }
    case 2: {
      const vis = get('Visee') as THREE.Mesh | undefined;
      if (vis) {
        vis.material = (vis.material as THREE.MeshStandardMaterial).clone();
        (vis.material as THREE.MeshStandardMaterial).transparent = true;
      }
      const stakes = [0, 1, 2, 3, 4, 5].map((k) => get(`Piquet_${k}`)).filter(Boolean) as THREE.Object3D[];
      return {
        g,
        update: (t) => {
          if (vis) (vis.material as THREE.MeshStandardMaterial).opacity = 0.35 + 0.65 * Math.abs(Math.sin(t * 3));
          const k = Math.floor(t * 1.2) % Math.max(1, stakes.length);
          stakes.forEach((s, j) => s.scale.setY(j === k ? 1.25 : 1));
        },
      };
    }
    case 3: {
      const anchor = get('Vol');
      let spin: ((dt: number, s?: number) => void) | null = null;
      let drone: THREE.Object3D | null = null;
      loadDrone()
        .then((d) => {
          const r = rigDrone(d);
          r.model.scale.setScalar(0.55);
          anchor?.add(r.model);
          drone = r.model;
          spin = r.spin;
        })
        .catch(() => {});
      let last = 0;
      return {
        g,
        update: (t) => {
          const dt = last ? Math.min(0.05, t - last) : 0.016;
          last = t;
          if (drone) {
            drone.position.y = Math.sin(t * 1.6) * 0.18;
            drone.rotation.y = Math.sin(t * 0.4) * 0.5;
          }
          spin?.(dt, 1);
        },
      };
    }
    case 4: {
      const jib = get('Fleche');
      const trolley = get('Chariot');
      const base = jib?.rotation.y ?? 0;
      return {
        g,
        update: (t) => {
          if (jib) jib.rotation.y = base + Math.sin(t * 0.3) * 0.9;
          if (trolley) trolley.position.x = 2.4 + (Math.sin(t * 0.5) + 1) * 1.5;
        },
      };
    }
    case 5: {
      const jet = get('Jet');
      return { g, update: (t) => jet && jet.scale.setY(0.92 + Math.sin(t * 2.4) * 0.08) };
    }
    case 6: {
      const loader = new THREE.TextureLoader();
      [webalpUrl, cantiaUrl, dvpUrl].forEach((url, k) => {
        const s = get(`Ecran_${k}`) as THREE.Mesh | undefined;
        if (!s) return;
        const tex = loader.load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        s.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      });
      const totems = [0, 1, 2].map((k) => get(`Totem_${k}`)).filter(Boolean) as THREE.Object3D[];
      const y0 = totems.map((o) => o.position.y);
      return { g, update: (t) => totems.forEach((o, k) => (o.position.y = y0[k] + Math.sin(t * 1.2 + k) * 0.08)) };
    }
    case 7: {
      const segs: THREE.Object3D[] = [];
      for (let k = 0; k < 60; k++) {
        const s = get(`Voussoir_${String(k).padStart(2, '0')}`);
        if (!s) break;
        segs.push(s);
      }
      return {
        g,
        update: (_t, local) => {
          // Encorbellement : les voussoirs se posent dans l'ordre à mesure qu'on approche
          const built = clamp01((local + 0.85) / 0.95) * segs.length;
          segs.forEach((s, k) => {
            const f = clamp01(built - k);
            s.visible = f > 0.02;
            s.scale.setScalar(Math.max(0.001, f));
          });
        },
      };
    }
  }
  return { g, update: () => {} };
}
