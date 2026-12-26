import { ShaderChunk, Vector3 } from "three";
import { CSM } from "three/examples/jsm/csm/CSM.js";
import { chainOnBeforeCompile } from "./seasonalMaterial";

const SAVED_CHUNKS = {
  lights_fragment_begin: ShaderChunk.lights_fragment_begin,
  lights_pars_begin: ShaderChunk.lights_pars_begin,
};

/**
 * Safe Cascaded Shadow Maps (CSM) manager for Three.js r187 WebGLRenderer:
 * - Splits sunlight into 3 texel-snapped frustum cascades (near detail around car/bike,
 *   mid trees/buildings, far valley shadows up to maxFar = 220m).
 * - Preserves existing material onBeforeCompile hooks (clearcoat flake, POM, leaf translucency,
 *   seasonal snow/puddles) via chainOnBeforeCompile.
 * - Restores Three.js global ShaderChunks cleanly on unmount so `/` Day/Night portfolio is untouched.
 */
export function createSafeCsmManager({
  camera,
  scene,
  cascades = 3,
  maxFar = 220,
  shadowMapSize = 1536,
}) {
  const csm = new CSM({
    camera,
    parent: scene,
    cascades,
    maxFar,
    mode: "practical",
    shadowMapSize,
    shadowBias: -0.00025,
    lightDirection: new Vector3(-0.42, -0.62, 0.64).normalize(),
    lightIntensity: 2.55,
    lightNear: 2,
    lightFar: 320,
    lightMargin: 85,
  });

  csm.fade = true;
  csm.lights.forEach((light, idx) => {
    light.shadow.normalBias = idx === 0 ? 0.025 : idx === 1 ? 0.06 : 0.14;
    light.shadow.radius = idx === 0 ? 1.8 : idx === 1 ? 2.6 : 3.2;
    light.shadow.autoUpdate = true;
  });
  csm.updateFrustums();

  const hookedMaterials = new WeakSet();

  function setupMaterialSafe(material) {
    if (!material || hookedMaterials.has(material)) return;
    if (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial) return;
    // Skip transparent water/smoke/glass overlays that don't benefit from cascade patching
    if (material.transparent && material.opacity < 0.5 && !material.alphaTest) return;

    hookedMaterials.add(material);
    material.defines = material.defines || {};
    material.defines.USE_CSM = 1;
    material.defines.CSM_CASCADES = csm.cascades;
    material.defines.CSM_FADE = "";

    const breaksVec2 = [];
    csm.shaders.set(material, null);

    chainOnBeforeCompile(material, `csm-${csm.cascades}-fade`, (shader) => {
      const far = Math.min(csm.camera.far, csm.maxFar);
      csm._getExtendedBreaks(breaksVec2);
      shader.uniforms.CSM_cascades = { value: breaksVec2 };
      shader.uniforms.cameraNear = { value: csm.camera.near };
      shader.uniforms.shadowFar = { value: far };
      csm.shaders.set(material, shader);
    });
  }

  function scanScene() {
    scene.traverse((obj) => {
      if (!obj.isMesh && !obj.isInstancedMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (let i = 0; i < mats.length; i++) {
        setupMaterialSafe(mats[i]);
      }
    });
  }

  function setSun(dirTowardLight, color, intensity, shadowIntensity = 1) {
    // CSM expects lightDirection pointing FROM sun TO scene
    csm.lightDirection.copy(dirTowardLight).negate().normalize();
    csm.lightIntensity = intensity;
    for (let i = 0; i < csm.lights.length; i++) {
      const light = csm.lights[i];
      light.color.copy(color);
      light.intensity = intensity;
      light.shadow.intensity = shadowIntensity;
    }
  }

  function update() {
    csm.update();
  }

  function dispose() {
    csm.remove();
    csm.shaders.forEach((_, material) => {
      if (material?.defines) {
        delete material.defines.USE_CSM;
        delete material.defines.CSM_CASCADES;
        delete material.defines.CSM_FADE;
      }
      if (material?.userData?.__shaderHooks) {
        material.userData.__shaderHooks = material.userData.__shaderHooks.filter(
          (h) => !h.key.startsWith("csm-")
        );
      }
      material.needsUpdate = true;
    });
    csm.shaders.clear();
    // Restore global Three.js ShaderChunks cleanly so Day/Night portfolio renders untouched
    ShaderChunk.lights_fragment_begin = SAVED_CHUNKS.lights_fragment_begin;
    ShaderChunk.lights_pars_begin = SAVED_CHUNKS.lights_pars_begin;
  }

  return { csm, scanScene, setupMaterialSafe, setSun, update, dispose };
}
