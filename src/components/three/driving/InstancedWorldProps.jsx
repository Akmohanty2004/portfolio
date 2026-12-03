import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROP_PLACEMENTS } from "../../../constants/drivingWorldData";
import {
  createFoliageCanopyTexture,
  createPineBoughTexture,
  createRealisticBarkTexture,
} from "../realisticAssets";
import { createPineSprigAlphaTexture, createRockSurfaceTexture } from "./drivingTextures";

const OAK_TINTS = ["#ffffff", "#e7f6dc", "#d9f0c7", "#eef5cf", "#f3e8be"];
const PINE_TINTS = ["#ffffff", "#dceee0", "#cde5d3", "#e6f2e2"];
const ROCK_TINTS = ["#8b939c", "#747c85", "#9ca3af", "#7f857b"];

function createLampPoolTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0.0, "rgba(254, 240, 185, 0.55)");
  g.addColorStop(0.45, "rgba(251, 191, 36, 0.18)");
  g.addColorStop(1.0, "rgba(251, 191, 36, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an organic multi-lobe foliage geometry (non-spherical displaced cluster)
 * so trees catch natural sunlit highlights & branch shadows instead of geometric balls.
 */
function buildOrganicCanopyGeo() {
  const geo = new THREE.IcosahedronGeometry(1.55, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      0.18 * Math.sin(x * 2.4 + y * 1.8) +
      0.14 * Math.cos(z * 2.7 - y * 2.1) +
      0.1 * Math.sin((x + z) * 3.1);
    pos.setXYZ(i, x * n * 1.12, y * n * 0.88, z * n * 1.12);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates natural displaced quarry/granite boulder geometry.
 */
function buildDisplacedBoulderGeo() {
  const geo = new THREE.IcosahedronGeometry(1.15, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crag =
      1 +
      0.24 * Math.sin(x * 2.9 + 0.7) * Math.cos(z * 2.6 - 0.4) +
      0.15 * Math.cos(y * 3.4 + x * 1.7);
    const flatBottom = y < 0 ? 0.65 : 1.0;
    pos.setXYZ(i, x * crag, y * crag * flatBottom, z * crag);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeping cobra-head highway streetlight cantilevered arm curving seamlessly from mast to luminaire.
 */
function buildStreetlightArmGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.35, 0),
    new THREE.Vector3(-0.35, 6.72, 0),
    new THREE.Vector3(-0.92, 6.92, 0),
    new THREE.Vector3(-1.5, 6.9, 0),
  ]);
  return new THREE.TubeGeometry(curve, 12, 0.055, 8, false);
}

/**
 * Photorealistic GPU-Instanced World Props synchronized directly with shared world colliders:
 * - Multi-limb Broadleaf Oaks with outer lacy alpha-cutout botanical leaf sprays
 * - Tiered Alpine Pines with feathery scalloped spruce branch whorls
 * - Displaced weathered granite valley boulders
 * - Concrete-footed Cobra-Head LED streetlights with sweeping arms & responsive road glow pools
 */
export function InstancedWorldProps({ timeOfDayRef, seasonStateRef, graphicsQuality }) {
  const qualityMult = graphicsQuality === "low" ? 0.55 : graphicsQuality === "medium" ? 0.8 : 1;

  const textures = useMemo(() => {
    const bark = createRealisticBarkTexture();
    const pineCore = createPineBoughTexture();
    const pineSprig = createPineSprigAlphaTexture();
    const canopy = createFoliageCanopyTexture("#124023", "#236e38", "#5eb848");
    const rock = createRockSurfaceTexture();
    const lampPool = createLampPoolTexture();
    return { bark, pineCore, pineSprig, canopy, rock, lampPool };
  }, []);

  const geos = useMemo(
    () => ({
      oakCanopy: buildOrganicCanopyGeo(),
      boulder: buildDisplacedBoulderGeo(),
      lampArm: buildStreetlightArmGeo(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      textures.bark.dispose();
      textures.pineCore.dispose();
      textures.pineSprig.dispose();
      textures.canopy.dispose();
      textures.rock.dispose();
      textures.lampPool.dispose();
      geos.oakCanopy.dispose();
      geos.boulder.dispose();
      geos.lampArm.dispose();
    };
  }, [textures, geos]);

  const placements = useMemo(
    () => ({
      pines: PROP_PLACEMENTS.pines.slice(0, Math.round(PROP_PLACEMENTS.pines.length * qualityMult)),
      oaks: PROP_PLACEMENTS.oaks.slice(0, Math.round(PROP_PLACEMENTS.oaks.length * qualityMult)),
      boulders: PROP_PLACEMENTS.boulders.slice(
        0,
        Math.round(PROP_PLACEMENTS.boulders.length * qualityMult)
      ),
      lamps: PROP_PLACEMENTS.lamps,
      studs: PROP_PLACEMENTS.studs,
    }),
    [qualityMult]
  );

  const pineTrunkRef = useRef(null);
  const pineLowRef = useRef(null);
  const pineMidRef = useRef(null);
  const pineTopRef = useRef(null);
  const pineBoughARef = useRef(null);
  const pineBoughBRef = useRef(null);

  const oakTrunkRef = useRef(null);
  const oakRootRef = useRef(null);
  const oakBranchLRef = useRef(null);
  const oakBranchRRef = useRef(null);
  const oakCrownLowRef = useRef(null);
  const oakCrownTopRef = useRef(null);
  const oakSprayARef = useRef(null);
  const oakSprayBRef = useRef(null);

  const boulderRef = useRef(null);

  const lampBaseRef = useRef(null);
  const lampPoleRef = useRef(null);
  const lampArmRef = useRef(null);
  const lampHousingRef = useRef(null);
  const lampBulbRef = useRef(null);
  const lampPoolRef = useRef(null);
  const lampBulbMatRef = useRef(null);
  const lampPoolMatRef = useRef(null);
  const studRef = useRef(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    // 1. Layered Feathery Pines
    placements.pines.forEach((p, idx) => {
      col.set(PINE_TINTS[idx % PINE_TINTS.length]);

      dummy.position.set(p.x, p.y + 1.9 * p.scale, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pineTrunkRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, p.y + 2.75 * p.scale, p.z);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      pineLowRef.current?.setMatrixAt(idx, dummy.matrix);
      pineLowRef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 4.25 * p.scale, p.z);
      dummy.rotation.set(0, p.rot + 0.7, 0);
      dummy.updateMatrix();
      pineMidRef.current?.setMatrixAt(idx, dummy.matrix);
      pineMidRef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 5.65 * p.scale, p.z);
      dummy.rotation.set(0, p.rot + 1.4, 0);
      dummy.updateMatrix();
      pineTopRef.current?.setMatrixAt(idx, dummy.matrix);
      pineTopRef.current?.setColorAt(idx, col);

      // Feathery scalloped horizontal pine branch disks breaking up cone silhouettes
      dummy.position.set(p.x, p.y + 2.35 * p.scale, p.z);
      dummy.rotation.set(-Math.PI / 2 + 0.08, 0, p.rot);
      dummy.scale.setScalar(p.scale * 4.4);
      dummy.updateMatrix();
      pineBoughARef.current?.setMatrixAt(idx, dummy.matrix);
      pineBoughARef.current?.setColorAt(idx, col);

      dummy.position.set(p.x, p.y + 3.85 * p.scale, p.z);
      dummy.rotation.set(-Math.PI / 2 - 0.06, 0, p.rot + 0.9);
      dummy.scale.setScalar(p.scale * 3.3);
      dummy.updateMatrix();
      pineBoughBRef.current?.setMatrixAt(idx, dummy.matrix);
      pineBoughBRef.current?.setColorAt(idx, col);
    });
    [pineTrunkRef, pineLowRef, pineMidRef, pineTopRef, pineBoughARef, pineBoughBRef].forEach((r) => {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    });

    // 2. Multi-Limb Organic Broadleaf Oaks + Lacy Foliage Sprays
    placements.oaks.forEach((o, idx) => {
      col.set(OAK_TINTS[idx % OAK_TINTS.length]);
      const cosR = Math.cos(o.rot);
      const sinR = Math.sin(o.rot);

      // Root flare collar & tapered main trunk
      dummy.position.set(o.x, o.y + 0.35 * o.scale, o.z);
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakRootRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x, o.y + 1.65 * o.scale, o.z);
      dummy.rotation.set(0.04, o.rot, -0.03);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakTrunkRef.current?.setMatrixAt(idx, dummy.matrix);

      // Forked major tree limbs supporting lateral foliage clusters
      dummy.position.set(o.x + cosR * 0.55 * o.scale, o.y + 2.9 * o.scale, o.z - sinR * 0.55 * o.scale);
      dummy.rotation.set(0.18, o.rot, -0.52);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakBranchLRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(o.x - cosR * 0.52 * o.scale, o.y + 3.05 * o.scale, o.z + sinR * 0.52 * o.scale);
      dummy.rotation.set(-0.18, o.rot, 0.5);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakBranchRRef.current?.setMatrixAt(idx, dummy.matrix);

      // Two asymmetrical sculpted organic foliage canopy masses
      dummy.position.set(o.x - cosR * 0.35 * o.scale, o.y + 3.7 * o.scale, o.z + sinR * 0.35 * o.scale);
      dummy.rotation.set(0.1, o.rot, 0);
      dummy.scale.setScalar(o.scale * 1.15);
      dummy.updateMatrix();
      oakCrownLowRef.current?.setMatrixAt(idx, dummy.matrix);
      oakCrownLowRef.current?.setColorAt(idx, col);

      dummy.position.set(o.x + cosR * 0.42 * o.scale, o.y + 4.35 * o.scale, o.z - sinR * 0.42 * o.scale);
      dummy.rotation.set(-0.1, o.rot + 1.2, 0.08);
      dummy.scale.setScalar(o.scale * 0.98);
      dummy.updateMatrix();
      oakCrownTopRef.current?.setMatrixAt(idx, dummy.matrix);
      oakCrownTopRef.current?.setColorAt(idx, col);

      // Crossed alpha-cutout leaf spray planes giving sunlit leafy silhouette edges
      dummy.position.set(o.x, o.y + 4.15 * o.scale, o.z);
      dummy.rotation.set(0, o.rot + 0.35, 0);
      dummy.scale.setScalar(o.scale * 5.2);
      dummy.updateMatrix();
      oakSprayARef.current?.setMatrixAt(idx, dummy.matrix);
      oakSprayARef.current?.setColorAt(idx, col);

      dummy.position.set(o.x, o.y + 4.15 * o.scale, o.z);
      dummy.rotation.set(0, o.rot + 1.92, 0);
      dummy.scale.setScalar(o.scale * 5.0);
      dummy.updateMatrix();
      oakSprayBRef.current?.setMatrixAt(idx, dummy.matrix);
      oakSprayBRef.current?.setColorAt(idx, col);
    });
    [
      oakRootRef,
      oakTrunkRef,
      oakBranchLRef,
      oakBranchRRef,
      oakCrownLowRef,
      oakCrownTopRef,
      oakSprayARef,
      oakSprayBRef,
    ].forEach((r) => {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      }
    });

    // 3. Sculpted Quarry Boulders
    placements.boulders.forEach((b, idx) => {
      col.set(ROCK_TINTS[idx % ROCK_TINTS.length]);
      dummy.position.set(b.x, b.y + 0.1 * b.scale, b.z);
      dummy.rotation.set(b.rot * 0.25, b.rot, b.rot * 0.15);
      dummy.scale.set(b.scale * 1.28, b.scale * 0.78, b.scale * 1.05);
      dummy.updateMatrix();
      boulderRef.current?.setMatrixAt(idx, dummy.matrix);
      boulderRef.current?.setColorAt(idx, col);
    });
    if (boulderRef.current) {
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
    }

    // 4. Unified Cobra-Head Streetlights (all elements aligned cleanly to lamp post frame)
    placements.lamps.forEach((l, idx) => {
      dummy.rotation.set(0, l.yaw, 0);
      dummy.scale.setScalar(1);

      dummy.position.set(l.x, 0.24, l.z);
      dummy.updateMatrix();
      lampBaseRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(l.x, 3.3, l.z);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(l.x, 0, l.z);
      dummy.updateMatrix();
      lampArmRef.current?.setMatrixAt(idx, dummy.matrix);

      const cosY = Math.cos(l.yaw);
      const sinY = Math.sin(l.yaw);
      const headX = l.x - cosY * 1.68;
      const headZ = l.z + sinY * 1.68;

      dummy.position.set(headX, 6.9, headZ);
      dummy.updateMatrix();
      lampHousingRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(headX, 6.79, headZ);
      dummy.updateMatrix();
      lampBulbRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(headX, 0.08, headZ);
      dummy.rotation.set(-Math.PI / 2, 0, l.yaw);
      dummy.updateMatrix();
      lampPoolRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    [lampBaseRef, lampPoleRef, lampArmRef, lampHousingRef, lampBulbRef, lampPoolRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });

    // 5. Highway Amber Reflector Studs
    placements.studs.forEach((s, idx) => {
      dummy.position.set(s.x, 0.062, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      studRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (studRef.current) studRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  useFrame(() => {
    const tod = timeOfDayRef?.current ?? 0.2;
    const rain = seasonStateRef?.current?.rain || 0;
    const duskFactor = THREE.MathUtils.clamp(
      THREE.MathUtils.smoothstep(tod, 0.32, 0.85) + rain * 0.55,
      0,
      1
    );
    if (lampBulbMatRef.current) {
      lampBulbMatRef.current.emissiveIntensity = 0.45 + duskFactor * 4.2;
    }
    if (lampPoolMatRef.current) {
      lampPoolMatRef.current.opacity = 0.04 + duskFactor * 0.48;
    }
  });

  return (
    <group>
      {/* Realistic Feathery Alpine Spruce / Pine Trees */}
      {placements.pines.length > 0 && (
        <group>
          <instancedMesh ref={pineTrunkRef} args={[null, null, placements.pines.length]} castShadow>
            <cylinderGeometry args={[0.14, 0.34, 4.0, 9]} />
            <meshStandardMaterial map={textures.bark} roughness={0.94} />
          </instancedMesh>
          <instancedMesh ref={pineLowRef} args={[null, null, placements.pines.length]} castShadow receiveShadow>
            <coneGeometry args={[2.05, 2.5, 11]} />
            <meshStandardMaterial map={textures.pineCore} roughness={0.88} />
          </instancedMesh>
          <instancedMesh ref={pineMidRef} args={[null, null, placements.pines.length]} castShadow receiveShadow>
            <coneGeometry args={[1.55, 2.3, 11]} />
            <meshStandardMaterial map={textures.pineCore} roughness={0.86} />
          </instancedMesh>
          <instancedMesh ref={pineTopRef} args={[null, null, placements.pines.length]} castShadow receiveShadow>
            <coneGeometry args={[1.05, 1.9, 10]} />
            <meshStandardMaterial map={textures.pineCore} roughness={0.84} />
          </instancedMesh>
          <instancedMesh ref={pineBoughARef} args={[null, null, placements.pines.length]}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={textures.pineSprig}
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.9}
            />
          </instancedMesh>
          <instancedMesh ref={pineBoughBRef} args={[null, null, placements.pines.length]}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={textures.pineSprig}
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.9}
            />
          </instancedMesh>
        </group>
      )}

      {/* Multi-Limb Sculpted Broadleaf Oaks + Lacy Alpha-Cutout Leaf Silhouettes */}
      {placements.oaks.length > 0 && (
        <group>
          <instancedMesh ref={oakRootRef} args={[null, null, placements.oaks.length]} receiveShadow>
            <cylinderGeometry args={[0.28, 0.52, 0.72, 9]} />
            <meshStandardMaterial map={textures.bark} roughness={0.96} />
          </instancedMesh>
          <instancedMesh ref={oakTrunkRef} args={[null, null, placements.oaks.length]} castShadow>
            <cylinderGeometry args={[0.16, 0.3, 3.1, 9]} />
            <meshStandardMaterial map={textures.bark} roughness={0.93} />
          </instancedMesh>
          <instancedMesh ref={oakBranchLRef} args={[null, null, placements.oaks.length]} castShadow>
            <cylinderGeometry args={[0.07, 0.14, 1.8, 7]} />
            <meshStandardMaterial map={textures.bark} roughness={0.93} />
          </instancedMesh>
          <instancedMesh ref={oakBranchRRef} args={[null, null, placements.oaks.length]} castShadow>
            <cylinderGeometry args={[0.07, 0.14, 1.8, 7]} />
            <meshStandardMaterial map={textures.bark} roughness={0.93} />
          </instancedMesh>
          <instancedMesh
            ref={oakCrownLowRef}
            args={[geos.oakCanopy, null, placements.oaks.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={textures.canopy} roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={oakCrownTopRef}
            args={[geos.oakCanopy, null, placements.oaks.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={textures.canopy} roughness={0.84} />
          </instancedMesh>
          <instancedMesh ref={oakSprayARef} args={[null, null, placements.oaks.length]}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={textures.canopy}
              alphaTest={0.48}
              side={THREE.DoubleSide}
              roughness={0.88}
            />
          </instancedMesh>
          <instancedMesh ref={oakSprayBRef} args={[null, null, placements.oaks.length]}>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={textures.canopy}
              alphaTest={0.48}
              side={THREE.DoubleSide}
              roughness={0.88}
            />
          </instancedMesh>
        </group>
      )}

      {/* Natural Displaced Granite Boulders */}
      {placements.boulders.length > 0 && (
        <instancedMesh
          ref={boulderRef}
          args={[geos.boulder, null, placements.boulders.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={textures.rock} roughness={0.92} metalness={0.04} />
        </instancedMesh>
      )}

      {/* Architectural Cobra-Head Highway Streetlights + Evening Road Glow Pools */}
      <instancedMesh ref={lampBaseRef} args={[null, null, placements.lamps.length]} receiveShadow castShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.5, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={lampPoleRef} args={[null, null, placements.lamps.length]} castShadow>
        <cylinderGeometry args={[0.065, 0.125, 6.2, 10]} />
        <meshStandardMaterial color="#27313d" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={lampArmRef} args={[geos.lampArm, null, placements.lamps.length]} castShadow>
        <meshStandardMaterial color="#27313d" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={lampHousingRef} args={[null, null, placements.lamps.length]} castShadow>
        <boxGeometry args={[0.92, 0.14, 0.42]} />
        <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={lampBulbRef} args={[null, null, placements.lamps.length]}>
        <boxGeometry args={[0.72, 0.06, 0.32]} />
        <meshStandardMaterial
          ref={lampBulbMatRef}
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={0.65}
          roughness={0.18}
        />
      </instancedMesh>
      <instancedMesh ref={lampPoolRef} args={[null, null, placements.lamps.length]}>
        <planeGeometry args={[12.5, 12.5]} />
        <meshBasicMaterial
          ref={lampPoolMatRef}
          map={textures.lampPool}
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Cat-Eye Reflective Road Studs */}
      <instancedMesh ref={studRef} args={[null, null, placements.studs.length]}>
        <boxGeometry args={[0.16, 0.045, 0.24]} />
        <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.0} />
      </instancedMesh>
    </group>
  );
}
