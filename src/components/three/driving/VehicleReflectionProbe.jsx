import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

function captureCubeReflection(renderer, worldScene, cubeCam, carObj, bikeObj, avatarObj, c, isBike) {
  cubeCam.position.set(c.x, c.y + (isBike ? 0.92 : 0.98), c.z);

  const prevCarVis = carObj?.visible;
  const prevBikeVis = bikeObj?.visible;
  const prevAvatarVis = avatarObj?.visible;
  if (carObj) carObj.visible = false;
  if (bikeObj) bikeObj.visible = false;
  if (avatarObj) avatarObj.visible = false;

  const prevTarget = renderer.getRenderTarget();
  const prevShadowAuto = renderer.shadowMap.autoUpdate;
  const prevToneMapping = renderer.toneMapping;

  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping;
  cubeCam.update(renderer, worldScene);

  renderer.shadowMap.autoUpdate = prevShadowAuto;
  renderer.toneMapping = prevToneMapping;
  renderer.setRenderTarget(prevTarget);

  if (carObj && prevCarVis !== undefined) carObj.visible = prevCarVis;
  if (bikeObj && prevBikeVis !== undefined) bikeObj.visible = prevBikeVis;
  if (avatarObj && prevAvatarVis !== undefined) avatarObj.visible = prevAvatarVis;
}

/**
 * Real-time CubeCamera environment reflection probe mounted at the active vehicle center.
 * Captures the actual live sky dome, drifting clouds, trees, waterfall, mountains, and
 * buildings around the car/bike so clearcoat paint, glass, mirrors, exhausts, and rims
 * genuinely mirror the surrounding world in real time!
 */
export function VehicleReflectionProbe({
  carRef,
  bikeRef,
  avatarRef,
  carPhysRef,
  vehicleTypeRef,
  envMapRef,
  graphicsQuality,
}) {
  const { gl } = useThree();
  const frameCounterRef = useRef(0);

  const probe = useMemo(() => {
    if (graphicsQuality === "low") return null;
    const res = graphicsQuality === "ultra" ? 256 : graphicsQuality === "high" ? 192 : 128;
    const isWebGL2 = gl.capabilities.isWebGL2;
    const type = isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const cubeRT = new THREE.WebGLCubeRenderTarget(res, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      type,
    });
    const cubeCam = new THREE.CubeCamera(0.75, 620, cubeRT);
    return { cubeRT, cubeCam };
  }, [gl, graphicsQuality]);

  useEffect(() => {
    if (!probe) {
      envMapRef.current = null;
      return;
    }
    envMapRef.current = probe.cubeRT.texture;
    return () => {
      if (envMapRef.current === probe.cubeRT.texture) {
        envMapRef.current = null;
      }
      probe.cubeRT.dispose();
    };
  }, [probe, envMapRef]);

  useFrame((state) => {
    if (!probe || !carPhysRef?.current) return;
    frameCounterRef.current += 1;
    const skip = graphicsQuality === "ultra" ? 1 : graphicsQuality === "high" ? 2 : 4;
    if (frameCounterRef.current > 2 && frameCounterRef.current % skip !== 0) return;

    captureCubeReflection(
      state.gl,
      state.scene,
      probe.cubeCam,
      carRef?.current,
      bikeRef?.current,
      avatarRef?.current,
      carPhysRef.current,
      vehicleTypeRef?.current === "bike"
    );
  });

  return null;
}
