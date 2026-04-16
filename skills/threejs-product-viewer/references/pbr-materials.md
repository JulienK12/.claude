# PBR Materials & Dynamic Swapping

## MeshPhysicalMaterial — Core Properties

```javascript
// Opaque plastic/metal (shell, buttons)
const shellMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xff0000,
  roughness: 0.5,
  metalness: 0,
  clearcoat: 0.3,
  clearcoatRoughness: 0.2,
});

// Transparent/translucent (clear shells, lenses)
const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  metalness: 0,
  roughness: 0.1,
  transmission: 1.0,    // 0 = opaque, 1 = fully transparent
  thickness: 0.5,       // virtual thickness for refraction
  ior: 1.5,             // index of refraction (glass ~1.5)
  transparent: true,
  side: THREE.DoubleSide,
});

// Semi-transparent tinted (colored translucent shells)
const tintedShellMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x6633cc,       // purple tint
  metalness: 0,
  roughness: 0.15,
  transmission: 0.85,
  thickness: 1.0,
  ior: 1.45,
  clearcoat: 0.5,
  clearcoatRoughness: 0.1,
  transparent: true,
  side: THREE.DoubleSide,
});
```

## Key Properties Reference

| Property | Range | Usage |
|----------|-------|-------|
| `color` | Color | Base color |
| `roughness` | 0–1 | 0 = mirror, 1 = matte |
| `metalness` | 0–1 | 0 = dielectric, 1 = metal |
| `transmission` | 0–1 | Light passes through (requires `transparent: true`) |
| `thickness` | float | Virtual thickness for refraction effect |
| `ior` | 1.0–2.333 | Index of refraction (glass=1.5, water=1.33, plastic=1.45) |
| `clearcoat` | 0–1 | Clear lacquer layer on top |
| `clearcoatRoughness` | 0–1 | Roughness of clear coat |
| `specularIntensity` | 0–1 | Specular reflection strength |
| `specularColor` | Color | Tint of specular reflection |
| `envMapIntensity` | float | Environment reflection strength |

## Dynamic Color Swapping (Product Configurator)

```javascript
// Store mesh references after model load
const meshRefs = {};
gltf.scene.traverse((child) => {
  if (child.isMesh) meshRefs[child.name] = child;
});

// Swap color only
function setShellColor(hexColor) {
  meshRefs['Shell'].material.color.set(hexColor);
}

// Swap entire material (e.g., opaque → transparent)
function setShellMaterial(materialConfig) {
  const oldMat = meshRefs['Shell'].material;
  meshRefs['Shell'].material = new THREE.MeshPhysicalMaterial(materialConfig);
  oldMat.dispose();
}

// Swap texture
function setShellTexture(textureUrl) {
  new THREE.TextureLoader().load(textureUrl, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    meshRefs['Shell'].material.map = texture;
    meshRefs['Shell'].material.needsUpdate = true;
  });
}
```

## Material Presets Pattern (for configurators)

```javascript
const MATERIAL_PRESETS = {
  opaque: (color) => ({
    color,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
    transmission: 0,
    transparent: false,
  }),
  transparent: (color) => ({
    color,
    roughness: 0.1,
    metalness: 0,
    transmission: 0.9,
    thickness: 0.8,
    ior: 1.45,
    clearcoat: 0.5,
    transparent: true,
    side: THREE.DoubleSide,
  }),
  metallic: (color) => ({
    color,
    roughness: 0.3,
    metalness: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transmission: 0,
    transparent: false,
  }),
};

// Usage
function applyPreset(meshName, presetName, color) {
  const config = MATERIAL_PRESETS[presetName](color);
  const mesh = meshRefs[meshName];
  mesh.material.dispose();
  mesh.material = new THREE.MeshPhysicalMaterial(config);
}
```

## Environment Map (critical for PBR realism)

Without an environment map, transmission and metallic materials look flat. Always set `scene.environment`. See the **Environment Map** section in the [main SKILL.md](../SKILL.md) for setup code (RoomEnvironment or HDR loading).
