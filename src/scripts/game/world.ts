/**
 * Le décor de la bulle : une vallée du Rhône en maquette topographique.
 * Fond de vallée plat où sont posées les étapes, montagnes tout autour avec
 * courbes de niveau, Rhône, vignes en terrasses, forêts, routes, ponts, nuages.
 */
import * as THREE from 'three';
import { C, mat } from './stations';

export const WORLD = { floor: 46, edge: 86, riverW: 3.2 };

// Bruit de valeur simple, déterministe
function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number) {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < 5; i++) {
    s += a * noise(x, y);
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return s;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Le Rhône traverse la vallée d'est en ouest. */
export const riverZ = (x: number) => 18 + Math.sin(x * 0.07) * 2.6 + Math.sin(x * 0.023 + 1) * 1.5;

/** Hauteur du terrain (0 sur le fond de vallée). */
export function heightAt(x: number, z: number) {
  const r = Math.hypot(x, z);
  const rise = smooth(WORLD.floor, WORLD.floor + 26, r);
  if (rise <= 0) return 0;
  const ridge = 1 - Math.abs(fbm(x * 0.035 + 7, z * 0.035) * 2 - 1); // crêtes
  let h = rise * (10 + 26 * ridge + 8 * fbm(x * 0.09, z * 0.09));
  // Le Rhône creuse une gorge à l'est et à l'ouest
  const dz = Math.abs(z - riverZ(x));
  h *= 0.12 + 0.88 * smooth(3, 16, dz);
  // Coteau sud (adret) plus doux : les vignes
  if (z < riverZ(x)) h *= 0.85;
  return h;
}

/** Matériau « maquette » avec courbes de niveau tracées dans le shader. */
function contourMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float step1 = 1.2;
        float f = abs(fract(vH / step1 + 0.5) - 0.5) / fwidth(vH / step1);
        float line = 1.0 - min(f, 1.0);
        float major = abs(fract(vH / (step1 * 5.0) + 0.5) - 0.5) / fwidth(vH / (step1 * 5.0));
        float lineM = 1.0 - min(major, 1.0);
        float on = step(0.15, vH);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.54, 0.5), line * 0.35 * on);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.31, 0.85), lineM * 0.5 * on);`,
      );
  };
  return m;
}

function buildTerrain() {
  const size = WORLD.edge * 2 + 20;
  const seg = 220;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const cFloor = new THREE.Color(0xefede7);
  const cSlope = new THREE.Color(0xdbd7cb);
  const cForest = new THREE.Color(0xb3bea6);
  const cSnow = new THREE.Color(0xffffff);
  const cRock = new THREE.Color(0xc7c3b8);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    let h = heightAt(x, z);
    // Bord de la maquette : on coupe net
    if (r > WORLD.edge) h = -1.2;
    pos.setY(i, h);
    c.copy(cFloor);
    if (h > 0.3) c.lerpColors(cFloor, cSlope, Math.min(1, h / 4));
    if (h > 5 && h < 17) c.lerp(cForest, 0.8 * smooth(5, 8, h) * (1 - smooth(14, 17, h)));
    if (h > 20) c.lerp(cRock, smooth(20, 24, h));
    if (h > 25) c.lerp(cSnow, smooth(25, 29, h));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, contourMaterial());
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  // Tranche de la maquette (socle)
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(WORLD.edge, WORLD.edge + 1, 6, 160, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 1, side: THREE.DoubleSide }));
  rim.position.y = -3.8;
  return { mesh, rim };
}

function buildRiver() {
  const pts: THREE.Vector3[] = [];
  for (let x = -WORLD.edge - 4; x <= WORLD.edge + 4; x += 1) pts.push(new THREE.Vector3(x, 0, riverZ(x)));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const n = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const side = new THREE.Vector3(-n.z, 0, n.x).multiplyScalar(WORLD.riverW / 2);
    const y = Math.max(0, heightAt(p.x, p.z)) + 0.06;
    pos.push(p.x + side.x, y, p.z + side.z, p.x - side.x, y, p.z - side.z);
    uv.push(i / 6, 0, i / 6, 1);
    if (i) idx.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, i * 2, i * 2 + 1, (i - 1) * 2 + 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const uniforms = { uTime: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTime; varying vec2 vUv;
      void main(){
#include <logdepthbuf_fragment>
        float edge = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float w = sin(vUv.x * 6.0 - uTime * 2.2 + sin(vUv.y * 9.0) * 1.5) * 0.5 + 0.5;
        float flecks = smoothstep(0.93, 1.0, w) * edge;
        vec3 deep = vec3(0.37, 0.62, 0.86);
        vec3 shallow = vec3(0.62, 0.8, 0.93);
        vec3 c = mix(shallow, deep, edge) + flecks * 0.18;
        gl_FragColor = vec4(c, 0.92);
      }`,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}

/** Route en ruban le long d'une courbe, avec ligne médiane pointillée. */
function ribbon(curve: THREE.Curve<THREE.Vector3>, width: number, y: number, n = 80) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const tg = curve.getTangent(t);
    const s = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x + s.x, y, p.z + s.z, p.x - s.x, y, p.z - s.z);
    if (i) idx.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, i * 2, i * 2 + 1, (i - 1) * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildRoads(stations: THREE.Vector3[]) {
  const group = new THREE.Group();
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 1 });
  const dashMat = new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.8, gapSize: 0.8 });
  const bridges: THREE.Vector3[] = [];
  const curves: THREE.Curve<THREE.Vector3>[] = [];
  // Rayons depuis Sion vers chaque étape, légèrement courbés
  stations.slice(1).forEach((p, i) => {
    const mid = p.clone().multiplyScalar(0.5);
    mid.add(new THREE.Vector3(-p.z, 0, p.x).normalize().multiplyScalar(i % 2 ? 3 : -3));
    curves.push(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), mid, p.clone()));
  });
  // Boucle extérieure entre les étapes
  const ring = stations.slice(1);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const mid = p.clone().add(q).multiplyScalar(0.5);
    mid.setLength(mid.length() * 1.12);
    curves.push(new THREE.QuadraticBezierCurve3(p.clone(), mid, q.clone()));
  });
  curves.forEach((cv) => {
    const m = new THREE.Mesh(ribbon(cv, 1.7, 0.03), roadMat);
    m.receiveShadow = true;
    group.add(m);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(80).map((p) => p.setY(0.05))), dashMat);
    line.computeLineDistances();
    group.add(line);
    // Croisement avec le Rhône → pont
    const pts = cv.getPoints(200);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1].z - riverZ(pts[i - 1].x);
      const b = pts[i].z - riverZ(pts[i].x);
      if (Math.sign(a) !== Math.sign(b)) {
        const p = pts[i];
        const dir = pts[i].clone().sub(pts[i - 1]).normalize();
        bridges.push(p);
        const br = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, WORLD.riverW + 3), mat.white);
        deck.position.y = 0.45;
        deck.castShadow = deck.receiveShadow = true;
        br.add(deck);
        for (const s of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, WORLD.riverW + 3), mat.ink);
          rail.position.set(s * 1.1, 0.75, 0);
          br.add(rail);
        }
        br.position.copy(p);
        br.rotation.y = Math.atan2(dir.x, dir.z);
        group.add(br);
      }
    }
  });
  return { group, curves };
}

let keepOut: THREE.Vector3[] = [];
const clear = (x: number, z: number, r = 9.5) => keepOut.every((p) => Math.hypot(p.x - x, p.z - z) > r);

/** Vignes en rangées sur le coteau sud, forêts sur les pentes. */
function buildVegetation() {
  const group = new THREE.Group();
  // Vignes
  const vineGeo = new THREE.BoxGeometry(0.16, 0.32, 1.6);
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x9aa58a, roughness: 1 });
  const vines = new THREE.InstancedMesh(vineGeo, vineMat, 2600);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  let n = 0;
  for (let x = -70; x <= 70 && n < 2600; x += 1.1) {
    for (let z = -80; z < 0 && n < 2600; z += 2) {
      const h = heightAt(x, z);
      const r = Math.hypot(x, z);
      if (h < 1.2 || h > 9 || r < WORLD.floor + 2) continue;
      if (noise(x * 0.08 + 3, z * 0.08) < 0.45) continue; // parcelles
      // Rangées orientées dans la pente
      const dx = heightAt(x + 0.5, z) - heightAt(x - 0.5, z);
      const dz = heightAt(x, z + 0.5) - heightAt(x, z - 0.5);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz));
      p.set(x + (hash(x, z) - 0.5) * 0.3, h + 0.16, z);
      vines.setMatrixAt(n++, m4.compose(p, q, s));
    }
  }
  vines.count = n;
  vines.castShadow = true;
  vines.receiveShadow = true;
  group.add(vines);

  // Forêts : sapins en deux cônes
  const treeGeo = new THREE.ConeGeometry(0.7, 2.2, 6);
  treeGeo.translate(0, 1.1, 0);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x8e9c86, roughness: 1, flatShading: true });
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, 1600);
  n = 0;
  for (let i = 0; i < 9000 && n < 1600; i++) {
    const a = hash(i, 1.3) * Math.PI * 2;
    const r = WORLD.floor + 2 + hash(i, 7.7) * 30;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 4 || h > 18) continue;
    if (z < riverZ(x) && h < 9) continue; // les vignes d'abord
    if (fbm(x * 0.06, z * 0.06 + 11) < 0.48) continue;
    const sc = 0.6 + hash(i, 3.1) * 0.8;
    s.set(sc, sc * (0.9 + hash(i, 9) * 0.5), sc);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i, 2) * 6);
    p.set(x, h - 0.1, z);
    trees.setMatrixAt(n++, m4.compose(p, q, s));
  }
  trees.count = n;
  trees.castShadow = true;
  group.add(trees);

  // Quelques arbres isolés dans la plaine
  const roundGeo = new THREE.IcosahedronGeometry(0.75, 0);
  roundGeo.translate(0, 1.4, 0);
  const plainTrees = new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({ color: 0xa9b59b, roughness: 1, flatShading: true }), 90);
  n = 0;
  for (let i = 0; i < 4000 && n < 90; i++) {
    const x = (hash(i, 5) - 0.5) * 2 * WORLD.floor;
    const z = (hash(i, 6) - 0.5) * 2 * WORLD.floor;
    const r = Math.hypot(x, z);
    if (r > WORLD.floor - 2 || !clear(x, z)) continue;
    const dr = Math.abs(z - riverZ(x));
    // ripisylve le long du Rhône, quelques bosquets ailleurs
    if (!(dr < 3.6 && dr > 2.2) && hash(i, 8) > 0.05) continue;
    const sc = 0.45 + hash(i, 4) * 0.4;
    s.set(sc, sc, sc);
    p.set(x, 0, z);
    plainTrees.setMatrixAt(n++, m4.compose(p, q.identity(), s));
  }
  plainTrees.count = n;
  plainTrees.castShadow = true;
  group.add(plainTrees);
  return group;
}

/** Ciel dégradé. */
function buildSky() {
  const geo = new THREE.SphereGeometry(400, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vP;
      void main(){
#include <logdepthbuf_fragment>
        float h = normalize(vP).y;
        vec3 top = vec3(0.42, 0.62, 0.9);
        vec3 mid = vec3(0.78, 0.86, 0.95);
        vec3 hor = vec3(0.957, 0.957, 0.945);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.75, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  return new THREE.Mesh(geo, m);
}

/** Nuages : grappes de sphères, ils dérivent lentement. */
function buildClouds() {
  const group = new THREE.Group();
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, flatShading: true });
  const clouds: { o: THREE.Group; speed: number; r: number; a: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    const k = 3 + Math.floor(hash(i, 2) * 4);
    for (let j = 0; j < k; j++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + hash(i, j) * 1.8, 1), cm);
      b.position.set((j - k / 2) * 1.9, hash(j, i) * 0.9, (hash(i + j, 3) - 0.5) * 2);
      b.scale.y = 0.62;
      b.castShadow = true;
      c.add(b);
    }
    const r = 20 + hash(i, 9) * 60;
    const a = hash(i, 4) * Math.PI * 2;
    c.position.set(Math.cos(a) * r, 22 + hash(i, 5) * 12, Math.sin(a) * r);
    group.add(c);
    clouds.push({ o: c, speed: 0.012 + hash(i, 6) * 0.02, r, a });
  }
  return {
    group,
    update: (t: number) => clouds.forEach((c) => {
      const a = c.a + t * c.speed;
      c.o.position.x = Math.cos(a) * c.r;
      c.o.position.z = Math.sin(a) * c.r;
    }),
  };
}

/** Oiseaux : quelques « V » qui tournent au-dessus de la vallée. */
function buildBirds() {
  const group = new THREE.Group();
  const birds: { o: THREE.Group; wl: THREE.Mesh; wr: THREE.Mesh; r: number; s: number; h: number; p: number }[] = [];
  const bm = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const o = new THREE.Group();
    const wg = new THREE.PlaneGeometry(0.7, 0.22);
    wg.translate(0.35, 0, 0);
    const wl = new THREE.Mesh(wg, bm);
    const wr = new THREE.Mesh(wg, bm);
    wr.rotation.y = Math.PI;
    o.add(wl, wr);
    group.add(o);
    birds.push({ o, wl, wr, r: 14 + hash(i, 1) * 40, s: 0.15 + hash(i, 2) * 0.12, h: 14 + hash(i, 3) * 10, p: hash(i, 4) * 6 });
  }
  return {
    group,
    update: (t: number) =>
      birds.forEach((b) => {
        const a = b.p + t * b.s;
        b.o.position.set(Math.cos(a) * b.r, b.h + Math.sin(t + b.p) * 0.8, Math.sin(a) * b.r);
        b.o.rotation.y = -a;
        const f = Math.sin(t * 9 + b.p) * 0.6;
        b.wl.rotation.x = -Math.PI / 2;
        b.wr.rotation.x = -Math.PI / 2;
        b.wl.rotation.y = f;
        b.wr.rotation.y = Math.PI - f;
      }),
  };
}

export function buildWorld(stations: THREE.Vector3[]) {
  keepOut = stations;
  const group = new THREE.Group();
  const terrain = buildTerrain();
  const river = buildRiver();
  const roads = buildRoads(stations);
  const veg = buildVegetation();
  const clouds = buildClouds();
  const birds = buildBirds();
  group.add(terrain.mesh, terrain.rim, river.mesh, roads.group, veg, clouds.group, birds.group);
  const sky = buildSky();
  return {
    group,
    sky,
    roads: roads.curves,
    loop: roads.curves.slice(stations.length - 1),
    update: (t: number) => {
      river.uniforms.uTime.value = t;
      clouds.update(t);
      birds.update(t);
    },
  };
}
