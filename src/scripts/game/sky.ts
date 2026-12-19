/**
 * Le ciel : relief swisstopo (swissALTI3D, quantized-mesh) habillé de SWISSIMAGE.
 * Données ouvertes de la Confédération, sans clé. Caméra en coordonnées ECEF.
 */
import * as THREE from 'three';
import { TilesRenderer, WGS84_ELLIPSOID } from '3d-tiles-renderer';
import * as tilesLib from '3d-tiles-renderer';
import { QuantizedMeshPlugin, ImageOverlayPlugin, XYZTilesOverlay, TilesFadePlugin } from '3d-tiles-renderer/plugins';

const D = Math.PI / 180;
const CAMERA_FRAME = (tilesLib as unknown as { CAMERA_FRAME: number }).CAMERA_FRAME;

// SWISSIMAGE ne couvre que la Suisse : hors de cette zone, une tuile neutre au lieu d'une erreur 400.
const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPondQCAANTAaQS56DcAAAAAElFTkSuQmCC';
const CH = { w: 5.9, e: 10.55, s: 45.8, n: 47.85 };
function onlySwitzerland(url: string) {
  const m = url.match(/\/3857\/(\d+)\/(\d+)\/(\d+)\.jpeg/);
  if (!m) return url;
  const [z, x, y] = [+m[1], +m[2], +m[3]];
  const n = 2 ** z;
  const lon = (i: number) => (i / n) * 360 - 180;
  const lat = (j: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * j) / n))) * 180) / Math.PI;
  const out = lon(x + 1) < CH.w || lon(x) > CH.e || lat(y) < CH.s || lat(y + 1) > CH.n;
  return out ? BLANK : url;
}

export type Pose = { lat: number; lon: number; h: number; az: number; el: number };

export function createSky(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc9d6e3);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8c8c86, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(50, 1, 5, 2e6);

  const tiles = new TilesRenderer('https://3d.geo.admin.ch/ch.swisstopo.terrain.3d/v1/layer.json');
  tiles.registerPlugin(new QuantizedMeshPlugin({}));
  tiles.registerPlugin(
    new ImageOverlayPlugin({
      renderer,
      overlays: [
        new XYZTilesOverlay({
          url: 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg',
          levels: 19,
          preprocessURL: onlySwitzerland,
        }),
      ],
    }),
  );
  tiles.registerPlugin(new TilesFadePlugin());
  tiles.errorTarget = 6;
  tiles.setCamera(camera);
  scene.add(tiles.group);

  const m = new THREE.Matrix4();
  const sc = new THREE.Vector3();
  const setPose = (p: Pose) => {
    WGS84_ELLIPSOID.getObjectFrame(p.lat * D, p.lon * D, p.h, p.az * D, p.el * D, 0, m, CAMERA_FRAME);
    m.decompose(camera.position, camera.quaternion, sc);
    camera.updateMatrixWorld();
    sun.position.copy(camera.position).multiplyScalar(1.001);
  };

  const resize = (w: number, h: number) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    tiles.setResolutionFromRenderer(camera, renderer);
  };

  const render = () => {
    camera.updateMatrixWorld();
    tiles.update();
    renderer.render(scene, camera);
  };

  return { scene, camera, tiles, setPose, resize, render, dispose: () => tiles.dispose() };
}
