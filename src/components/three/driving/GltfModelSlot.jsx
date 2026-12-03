import { useEffect, useState } from "react";
import * as THREE from "three";

let cachedManifestPromise = null;

function loadManifest() {
  if (!cachedManifestPromise) {
    cachedManifestPromise = fetch("/models/manifest.json")
      .then((res) => (res.ok ? res.json() : { models: {} }))
      .catch(() => ({ models: {} }));
  }
  return cachedManifestPromise;
}

/**
 * Optional external GLB/GLTF drop-in slot.
 * Checks `/models/manifest.json` cleanly; when an artist `.glb` is registered for `slotKey`,
 * dynamically imports GLTFLoader, enables cast/receiveShadow, and renders it.
 * Otherwise renders `children` (the built-in high-craft PBR 3D assembly) with zero network 404s.
 */
export function GltfModelSlot({ slotKey, children }) {
  const [loadedScene, setLoadedScene] = useState(null);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    let cancelled = false;

    loadManifest().then(async (manifest) => {
      const entry = manifest?.models?.[slotKey];
      if (!entry || !entry.url || cancelled) return;

      try {
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        if (cancelled) return;
        const loader = new GLTFLoader();
        loader.load(
          entry.url,
          (gltf) => {
            if (cancelled || !gltf?.scene) return;
            const root = gltf.scene.clone(true);
            root.traverse((obj) => {
              if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                if (obj.material) {
                  obj.material.needsUpdate = true;
                }
              }
            });
            // Auto-normalize height if custom GLB omits scale
            const box = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            box.getSize(size);
            setConfig({
              scale: entry.scale ?? 1,
              rotationY: entry.rotationY ?? 0,
              offsetY: entry.offsetY ?? -box.min.y,
            });
            setLoadedScene(root);
          },
          undefined,
          () => {
            // Keep procedural fallback seamlessly on load error
          }
        );
      } catch {
        // Fallback remains active
      }
    });

    return () => {
      cancelled = true;
    };
  }, [slotKey]);

  if (loadedScene && config) {
    return (
      <primitive
        object={loadedScene}
        scale={config.scale}
        rotation={[0, config.rotationY, 0]}
        position={[0, config.offsetY, 0]}
      />
    );
  }

  return children;
}
