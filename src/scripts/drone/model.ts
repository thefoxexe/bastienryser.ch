/**
 * Le drone modélisé dans Blender (tools/blender/mavic.py), exporté en GLB compressé (meshopt).
 * Nœuds animables : Helice_FL/FR/RL/RR (axe Y) et Camera (tangage de la nacelle, axe X).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

let pending: Promise<THREE.Object3D> | null = null;

export function loadDrone(): Promise<THREE.Object3D> {
  if (!pending) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    pending = loader.loadAsync('/models/drone.glb').then((g) => g.scene);
  }
  return pending;
}

let blurTex: THREE.Texture | null = null;
function propBlur() {
  if (!blurTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 63);
    grd.addColorStop(0, 'rgba(40,42,46,0)');
    grd.addColorStop(0.15, 'rgba(40,42,46,0.25)');
    grd.addColorStop(0.75, 'rgba(40,42,46,0.16)');
    grd.addColorStop(0.97, 'rgba(40,42,46,0.3)');
    grd.addColorStop(1, 'rgba(40,42,46,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    blurTex = new THREE.CanvasTexture(c);
  }
  return blurTex;
}

/** Copie du drone prête à animer. */
export function rigDrone(source: THREE.Object3D) {
  const model = source.clone(true);
  const props = ['FL', 'FR', 'RL', 'RR'].map((k) => model.getObjectByName(`Helice_${k}`)!).filter(Boolean);
  const dirs = [1, -1, -1, 1];
  const blades: THREE.Mesh[] = [];
  props.forEach((p) => {
    p.traverse((o) => (o as THREE.Mesh).isMesh && blades.push(o as THREE.Mesh));
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.2, 48),
      new THREE.MeshBasicMaterial({ map: propBlur(), transparent: true, depthWrite: false, opacity: 0 }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    p.add(disc);
    p.userData.disc = disc;
  });
  // Les pales partagent un matériau : on le rend transparent pour l'effet de rotation
  const bladeMat = blades[0]?.material as THREE.MeshStandardMaterial | undefined;
  if (bladeMat) {
    bladeMat.transparent = true;
  }
  const gimbal = model.getObjectByName('Camera') ?? new THREE.Object3D();
  model.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true;
  });
  /** speed : 0 (à l'arrêt) → 1 (plein régime). */
  const spin = (dt: number, speed = 1) => {
    props.forEach((p, i) => {
      p.rotation.y += dirs[i] * dt * (4 + speed * 34);
      ((p.userData.disc as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = Math.min(1, speed * 1.1);
    });
    if (bladeMat) bladeMat.opacity = 1 - Math.min(0.75, speed * 0.75);
  };
  return { model, props, gimbal, spin };
}
