import maplibregl, { type CustomLayerInterface, type Map as MapLibre } from "maplibre-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/*
 * The tower on the live map: public/models/tower.glb (built by
 * scripts/build-tower-model.mjs), drawn by three.js in MapLibre's own WebGL
 * context, so the neighbouring buildings hide it and it hides them.
 */
const MODEL = "/models/tower.glb";
const SUN = { heading: 232, altitude: 50 }; // degrees; from the south-west, so the shadow falls north-east

type Options = {
  id: string;
  /** Ground point under the middle of the podium. */
  lngLat: [number, number];
  /** Compass direction the front faces, in degrees. */
  facing: number;
  /** Metres. */
  height: number;
  /** Called each frame with where the tower's top is on screen, in pixels. */
  onTop: (point: { x: number; y: number }) => void;
  /** Called if the model cannot be loaded. */
  onError: () => void;
};

/** Every material the model came with, redrawn as flat, unglossed colour. */
function paint(model: THREE.Object3D) {
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const { color } = o.material as THREE.MeshStandardMaterial;
    o.material.dispose();
    // The model carries no normals: flat shading takes each face's from its own slope.
    o.material = new THREE.MeshLambertMaterial({ color, flatShading: true, side: THREE.DoubleSide });
    o.castShadow = true;
    o.receiveShadow = true;
  });
}

export function towerLayer({ id, lngLat, facing, height, onTop, onError }: Options): CustomLayerInterface {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  // three.js: x east, y up, z south, in metres. MapLibre: Mercator, y south, z up.
  const origin = maplibregl.MercatorCoordinate.fromLngLat(lngLat, 0);
  const metre = origin.meterInMercatorCoordinateUnits();
  const toMercator = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, origin.z)
    .scale(new THREE.Vector3(metre, -metre, metre))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const screen = new THREE.Vector4();
  let renderer: THREE.WebGLRenderer | null = null;
  let map: MapLibre | null = null;
  let removed = false;
  let shadowsDue = false;

  scene.add(new THREE.HemisphereLight("#fffaf0", "#d8c5a3", 2.1));
  const sun = new THREE.DirectionalLight("#fff4e2", 2.0);
  const heading = THREE.MathUtils.degToRad(SUN.heading);
  const altitude = THREE.MathUtils.degToRad(SUN.altitude);
  sun.position.set(Math.sin(heading) * Math.cos(altitude), Math.sin(altitude), -Math.cos(heading) * Math.cos(altitude)).multiplyScalar(220);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 90, bottom: -70, near: 20, far: 420 });
  scene.add(sun, sun.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), new THREE.ShadowMaterial({ color: "#4e373c", opacity: 0.22, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.15;
  ground.receiveShadow = true;
  scene.add(ground);

  return {
    id,
    type: "custom",
    renderingMode: "3d",
    onAdd(m, gl) {
      map = m;
      renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true });
      renderer.autoClear = false;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false; // nothing moves: the shadows are drawn once

      new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(MODEL)
        .then(({ scene: model }) => {
          if (removed || !renderer) return;
          paint(model);
          model.rotation.y = THREE.MathUtils.degToRad(180 - facing);
          scene.add(model);
          shadowsDue = true;
          m.triggerRepaint();
        })
        .catch(() => {
          if (!removed) onError();
        });
    },
    render(gl, { defaultProjectionData }) {
      if (!renderer || !map) return;
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix as unknown as number[]).multiply(toMercator);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.resetState();
      if (shadowsDue) {
        // MapLibre narrows the depth range for 3D layers, which would throw the
        // shadow map's depths out, so it is drawn at the full range, off screen.
        shadowsDue = false;
        const [near, far] = gl.getParameter(gl.DEPTH_RANGE) as Float32Array;
        const target = new THREE.WebGLRenderTarget(1, 1);
        gl.depthRange(0, 1);
        renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        target.dispose();
        renderer.resetState();
        gl.depthRange(near, far);
      }
      renderer.render(scene, camera);
      renderer.resetState();

      screen.set(0, height, 0, 1).applyMatrix4(camera.projectionMatrix);
      const { clientWidth, clientHeight } = map.getCanvas();
      if (screen.w > 0) onTop({ x: ((screen.x / screen.w + 1) / 2) * clientWidth, y: ((1 - screen.y / screen.w) / 2) * clientHeight });
    },
    onRemove() {
      removed = true;
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
      sun.shadow.dispose();
      renderer?.dispose();
      renderer = null;
      map = null;
    },
  };
}
