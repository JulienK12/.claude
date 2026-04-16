---
name: threejs-product-viewer
description: "Three.js product visualization — glTF/GLB loading, PBR materials, MeshPhysicalMaterial transmission, dynamic material swapping, environment maps, OrbitControls, lighting, shadows."
metadata:
  version: r175
  generated_at: 2026-03-21
  references_synced_at: 2026-03-21
---

# Three.js Product Viewer

Build interactive 3D product viewers with Three.js. Focused on glTF model loading, PBR materials, and dynamic material customization for product configurators.

## Scene Setup

```javascript
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
camera.position.set(0, 0.5, 2);

const scene = new THREE.Scene();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.update();

// Use setAnimationLoop for the render loop (handles WebXR, pauses when tab hidden)
renderer.setAnimationLoop(() => {
  controls.update(); // required if enableDamping
  renderer.render(scene, camera);
});
```

## Responsive Resize

```javascript
function onResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);
```

## Environment Map (critical for PBR realism)

Without an environment map, transmission and metallic materials look flat. Always set `scene.environment`:

```javascript
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(
  new RoomEnvironment(), 0.04
).texture;
pmremGenerator.dispose(); // free internal resources after generation
```

Or load an HDR:
```javascript
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

new RGBELoader().load(
  'environment.hdr',
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
  },
  undefined,
  (error) => console.error('HDR load error:', error)
);
```

## Lighting

Environment maps provide image-based lighting (IBL) but adding direct lights improves shadows and contrast on product shots:

```javascript
// Soft ambient fill
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

// Key light with shadows
const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(5, 10, 5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 0.1;
dirLight.shadow.camera.far = 50;
scene.add(dirLight);

// Enable shadow map on renderer
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
```

## Key Conventions

- Always dispose resources on cleanup: `renderer.dispose()`, `geometry.dispose()`, `material.dispose()`, `texture.dispose()`
- Use `THREE.SRGBColorSpace` for color textures and `renderer.outputColorSpace`
- Prefer `ACESFilmicToneMapping` for product shots
- Cap pixel ratio: `Math.min(window.devicePixelRatio, 2)` to avoid HiDPI perf issues
- Use `renderer.setAnimationLoop()` instead of manual `requestAnimationFrame`
- For Vue integration, use `ref()` for the container element and init in `onMounted()`, cleanup in `onBeforeUnmount()`

## Detailed References

- **[references/gltf-loading.md](references/gltf-loading.md)** — GLTFLoader, DRACOLoader, KTX2Loader, model traversal, animation
- **[references/pbr-materials.md](references/pbr-materials.md)** — MeshPhysicalMaterial, transmission, clearcoat, dynamic color/material swapping
