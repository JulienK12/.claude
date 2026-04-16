# glTF / GLB Model Loading

## GLTFLoader + DRACOLoader

```javascript
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const dracoLoader = new DRACOLoader();
// Use local Three.js decoder or CDN — pin the version to match your three.js release
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// Async/await style (preferred)
const gltf = await loader.loadAsync('models/product.glb');
scene.add(gltf.scene);

// Callback style with progress
loader.load(
  'models/product.glb',
  (gltf) => {
    scene.add(gltf.scene);
  },
  (progress) => {
    if (progress.total > 0) {
      const pct = (progress.loaded / progress.total * 100).toFixed(0);
      console.log(`${pct}% loaded`);
    }
  },
  (error) => console.error('GLTF load error:', error)
);
```

## KTX2 Texture Compression

```javascript
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// detectSupport is async in recent Three.js versions
const ktx2Loader = await new KTX2Loader()
  .setTranscoderPath('three/examples/jsm/libs/basis/')
  .detectSupport(renderer);

loader.setKTX2Loader(ktx2Loader);
loader.setMeshoptDecoder(MeshoptDecoder);
```

## Model Traversal

Access and modify meshes after loading:

```javascript
gltf.scene.traverse((child) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
    // Store reference by name for material swapping
    if (child.name === 'Shell') shellMesh = child;
    if (child.name === 'Screen') screenMesh = child;
    if (child.name === 'Lens') lensMesh = child;
  }
});
```

## Animations

```javascript
const mixer = new THREE.AnimationMixer(gltf.scene);
const clock = new THREE.Clock();

// Play first animation
if (gltf.animations.length > 0) {
  const action = mixer.clipAction(gltf.animations[0]);
  action.play();
}

// In render loop (using setAnimationLoop)
renderer.setAnimationLoop(() => {
  mixer.update(clock.getDelta());
  controls.update();
  renderer.render(scene, camera);
});
```

## Cleanup

```javascript
function disposeModel(object) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach(m => disposeMaterial(m));
      } else {
        disposeMaterial(child.material);
      }
    }
  });
  scene.remove(object);
}

function disposeMaterial(material) {
  for (const key of Object.keys(material)) {
    const value = material[key];
    if (value && typeof value.dispose === 'function') {
      value.dispose(); // disposes textures
    }
  }
  material.dispose();
}
```
