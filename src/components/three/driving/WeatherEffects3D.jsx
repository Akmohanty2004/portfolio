import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sampleOpenWorldTerrainY } from "../../../constants/drivingWorldData";
import {
  createMistPuffTexture,
  createPetalTexture,
  createRainRippleTexture,
  createSnowflakeTextureVariant,
} from "./drivingTextures";

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

function buildPointCloud(count, boxX, boxY, boxZ, seedOffset) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (seeded(i * 5 + 1 + seedOffset) - 0.5) * boxX;
    pos[i * 3 + 1] = seeded(i * 5 + 2 + seedOffset) * boxY;
    pos[i * 3 + 2] = (seeded(i * 5 + 3 + seedOffset) - 0.5) * boxZ;
    vel[i] = 0.72 + seeded(i * 5 + 4 + seedOffset) * 0.65;
    phase[i] = seeded(i * 7 + 9 + seedOffset) * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return { geo, vel, phase };
}

/**
 * Photorealistic Multi-Layer Seasonal Weather Engine:
 * - Winter Snow: 3-depth crystalline snowfall (distant powder mist, mid 6-point dendrites,
 *   near star bokeh flakes) with swirling gust curl + car-speed relative motion
 * - Monsoon Rain: slanted fast rain streaks + road surface expanding splash ripple rings
 * - Tire Spray & Snow Dust Wake: billowing translucent mist behind rear wheels while driving
 * - Spring Blossom Petals & Summer Golden Sunlit Dust Motes
 */
export function WeatherEffects3D({
  seasonStateRef,
  focusPosRef,
  carPhysRef,
  vehicleTypeRef,
  graphicsQuality,
  disableWake = false,
}) {
  const { camera } = useThree();
  const rainGroupRef = useRef(null);
  const rainLinesRef = useRef(null);
  const rainMatRef = useRef(null);
  const rippleMeshRef = useRef(null);
  const rippleMatRef = useRef(null);

  const snowFarRef = useRef(null);
  const snowMidRef = useRef(null);
  const snowNearRef = useRef(null);
  const snowFarMatRef = useRef(null);
  const snowMidMatRef = useRef(null);
  const snowNearMatRef = useRef(null);

  const petalRef = useRef(null);
  const petalMatRef = useRef(null);
  const dustRef = useRef(null);
  const dustMatRef = useRef(null);

  const wakeRef = useRef(null);
  const wakeMatRef = useRef(null);
  const wakePool = useRef(
    Array.from({ length: 18 }, (_, i) => ({
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: (i % 6) * 0.14,
      maxLife: 0.72,
      size: 0.55,
    }))
  );
  const wakeSpawnTimer = useRef(0);
  const wakeCursor = useRef(0);

  const countScale = graphicsQuality === "low" ? 0.45 : graphicsQuality === "medium" ? 0.75 : 1;
  const rainCount = Math.round(1800 * countScale);
  const rippleCount = Math.round(48 * countScale);
  const snowFarCount = Math.round(1300 * countScale);
  const snowMidCount = Math.round(920 * countScale);
  const snowNearCount = Math.round(420 * countScale);
  const petalCount = Math.round(150 * countScale);
  const dustCount = Math.round(180 * countScale);

  const textures = useMemo(() => {
    return {
      flakeDendrite: createSnowflakeTextureVariant(0),
      flakeStar: createSnowflakeTextureVariant(1),
      flakeBokeh: createSnowflakeTextureVariant(2),
      petal: createPetalTexture(),
      ripple: createRainRippleTexture(),
      mist: createMistPuffTexture(),
    };
  }, []);

  const rainGeo = useMemo(() => {
    const pos = new Float32Array(rainCount * 6);
    const box = 78;
    for (let i = 0; i < rainCount; i++) {
      const rx = (seeded(i * 4 + 1) - 0.5) * box;
      const ry = seeded(i * 4 + 2) * 32;
      const rz = (seeded(i * 4 + 3) - 0.5) * box;
      pos[i * 6] = rx;
      pos[i * 6 + 1] = ry;
      pos[i * 6 + 2] = rz;
      pos[i * 6 + 3] = rx - 0.18;
      pos[i * 6 + 4] = ry - 1.15;
      pos[i * 6 + 5] = rz - 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, [rainCount]);

  const snowFar = useMemo(() => buildPointCloud(snowFarCount, 110, 34, 110, 17), [snowFarCount]);
  const snowMid = useMemo(() => buildPointCloud(snowMidCount, 76, 28, 76, 113), [snowMidCount]);
  const snowNear = useMemo(() => buildPointCloud(snowNearCount, 42, 20, 42, 251), [snowNearCount]);
  const petals = useMemo(() => buildPointCloud(petalCount, 58, 16, 58, 401), [petalCount]);
  const dusts = useMemo(() => buildPointCloud(dustCount, 56, 15, 56, 577), [dustCount]);

  const rippleStateRef = useRef([]);
  useEffect(() => {
    rippleStateRef.current = Array.from({ length: rippleCount }, (_, i) => ({
      ox: (seeded(i * 7 + 1) - 0.5) * 44,
      oz: (seeded(i * 7 + 2) - 0.5) * 44,
      age: seeded(i * 7 + 3),
      speed: 0.9 + seeded(i * 7 + 4) * 0.9,
    }));
  }, [rippleCount]);

  const tmpDummy = useMemo(() => new THREE.Object3D(), []);
  const prevAnchor = useRef({ x: 0, z: 0, ready: false });

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
      rainGeo.dispose();
      snowFar.geo.dispose();
      snowMid.geo.dispose();
      snowNear.geo.dispose();
      petals.geo.dispose();
      dusts.geo.dispose();
    };
  }, [textures, rainGeo, snowFar, snowMid, snowNear, petals, dusts]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = seasonStateRef?.current;
    const rainAmt = s?.rain ?? 0;
    const snowAmt = s?.snow ?? 0;
    const activeKey = s?.activeKey || "spring";
    const springAmt = Math.max(0, 1 - rainAmt - snowAmt) * (activeKey === "spring" ? 1 : 0.25);
    const summerAmt = Math.max(0, 1 - rainAmt - snowAmt) * (activeKey === "summer" ? 1 : 0.15);

    const anchorX = camera.position.x * 0.65 + (focusPosRef?.current?.x || 0) * 0.35;
    const anchorZ = camera.position.z * 0.65 + (focusPosRef?.current?.z || 0) * 0.35;

    let moveDx = 0;
    let moveDz = 0;
    if (prevAnchor.current.ready) {
      moveDx = THREE.MathUtils.clamp(anchorX - prevAnchor.current.x, -4, 4);
      moveDz = THREE.MathUtils.clamp(anchorZ - prevAnchor.current.z, -4, 4);
    }
    prevAnchor.current = { x: anchorX, z: anchorZ, ready: true };

    // 1. Monsoon Rain Streaks
    if (rainGroupRef.current && rainLinesRef.current) {
      rainGroupRef.current.visible = rainAmt > 0.03;
      if (rainGroupRef.current.visible) {
        rainGroupRef.current.position.set(anchorX, 0, anchorZ);
        if (rainMatRef.current) {
          rainMatRef.current.opacity = Math.min(0.64, rainAmt * 0.62);
        }
        const attr = rainLinesRef.current.geometry.attributes.position;
        const arr = attr.array;
        const fallSpeed = 42;
        const windDrift = 5.4;
        for (let i = 0; i < rainCount; i++) {
          let ny1 = arr[i * 6 + 1] - fallSpeed * dt;
          let nx1 = arr[i * 6] - windDrift * dt - moveDx * 0.35;
          let nz1 = arr[i * 6 + 2] - moveDz * 0.35;
          if (ny1 < 0) ny1 += 32;
          if (nx1 < -39) nx1 += 78;
          if (nx1 > 39) nx1 -= 78;
          if (nz1 < -39) nz1 += 78;
          if (nz1 > 39) nz1 -= 78;
          arr[i * 6] = nx1;
          arr[i * 6 + 1] = ny1;
          arr[i * 6 + 2] = nz1;
          arr[i * 6 + 3] = nx1 - 0.18 - moveDx * 0.18;
          arr[i * 6 + 4] = ny1 - 1.15;
          arr[i * 6 + 5] = nz1 - 0.08 - moveDz * 0.18;
        }
        attr.needsUpdate = true;
      }
    }

    // 2. Ground Splash Ripple Rings on Wet Surfaces
    if (rippleMeshRef.current) {
      rippleMeshRef.current.visible = rainAmt > 0.12;
      if (rippleMeshRef.current.visible) {
        if (rippleMatRef.current) {
          rippleMatRef.current.opacity = Math.min(0.55, rainAmt * 0.52);
        }
        const fx = focusPosRef?.current?.x || 0;
        const fz = focusPosRef?.current?.z || 0;
        const rList = rippleStateRef.current;
        for (let i = 0; i < rList.length; i++) {
          const r = rList[i];
          r.age += dt * r.speed;
          if (r.age >= 1) {
            r.age = 0;
            r.ox = (seeded(t * 31 + i * 13) - 0.5) * 44;
            r.oz = (seeded(t * 17 + i * 29) - 0.5) * 44;
          }
          const rx = fx + r.ox;
          const rz = fz + r.oz;
          const ry = Math.max(-0.8, sampleOpenWorldTerrainY(rx, rz)) + 0.06;
          const sc = (0.25 + r.age * 1.15) * Math.max(0.01, 1 - Math.pow(r.age, 3));
          tmpDummy.position.set(rx, ry, rz);
          tmpDummy.rotation.set(-Math.PI / 2, 0, r.age * 1.2);
          tmpDummy.scale.set(sc, sc, 1);
          tmpDummy.updateMatrix();
          rippleMeshRef.current.setMatrixAt(i, tmpDummy.matrix);
        }
        rippleMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 3. 3-Layer Realistic Swirling Winter Snowfall (Far Powder Mist + Mid Dendrites + Near Bokeh)
    const updateSnowLayer = (ref, matRef, data, count, boxX, boxY, boxZ, baseFall, gustMul, maxOpacity) => {
      if (!ref.current) return;
      ref.current.visible = snowAmt > 0.02;
      if (!ref.current.visible) return;
      ref.current.position.set(anchorX, 0, anchorZ);
      if (matRef.current) {
        matRef.current.opacity = Math.min(maxOpacity, snowAmt * maxOpacity * 1.08);
      }
      const attr = ref.current.geometry.attributes.position;
      const arr = attr.array;
      const halfX = boxX * 0.5;
      const halfZ = boxZ * 0.5;
      const globalGustX = Math.sin(t * 0.42) * 1.45 + Math.cos(t * 0.19) * 0.85;
      const globalGustZ = Math.cos(t * 0.35) * 0.95;

      for (let i = 0; i < count; i++) {
        const ph = data.phase[i];
        const v = data.vel[i];
        let ny = arr[i * 3 + 1] - baseFall * v * dt;
        let nx =
          arr[i * 3] +
          (globalGustX * gustMul + Math.sin(t * 1.35 + ph) * 1.05 * gustMul) * dt -
          moveDx * 0.65;
        let nz =
          arr[i * 3 + 2] +
          (globalGustZ * gustMul + Math.cos(t * 1.05 + ph * 1.3) * 0.85 * gustMul) * dt -
          moveDz * 0.65;

        if (ny < 0) ny += boxY;
        if (nx > halfX) nx -= boxX;
        if (nx < -halfX) nx += boxX;
        if (nz > halfZ) nz -= boxZ;
        if (nz < -halfZ) nz += boxZ;

        arr[i * 3] = nx;
        arr[i * 3 + 1] = ny;
        arr[i * 3 + 2] = nz;
      }
      attr.needsUpdate = true;
    };

    updateSnowLayer(snowFarRef, snowFarMatRef, snowFar, snowFarCount, 110, 34, 110, 1.9, 0.72, 0.42);
    updateSnowLayer(snowMidRef, snowMidMatRef, snowMid, snowMidCount, 76, 28, 76, 2.8, 1.0, 0.68);
    updateSnowLayer(snowNearRef, snowNearMatRef, snowNear, snowNearCount, 42, 20, 42, 3.6, 1.35, 0.72);

    // 4. Spring Blossom Petals
    if (petalRef.current) {
      petalRef.current.visible = springAmt > 0.1;
      if (petalRef.current.visible) {
        petalRef.current.position.set(anchorX, 0, anchorZ);
        if (petalMatRef.current) petalMatRef.current.opacity = Math.min(0.68, springAmt * 0.68);
        const attr = petalRef.current.geometry.attributes.position;
        const arr = attr.array;
        for (let i = 0; i < petalCount; i++) {
          const ph = petals.phase[i];
          let ny = arr[i * 3 + 1] - 0.85 * petals.vel[i] * dt;
          let nx = arr[i * 3] + (1.1 + Math.sin(t * 1.1 + ph) * 0.9) * dt - moveDx * 0.5;
          let nz = arr[i * 3 + 2] + Math.cos(t * 0.85 + ph) * 0.7 * dt - moveDz * 0.5;
          if (ny < 0) ny += 16;
          if (nx > 29) nx -= 58;
          if (nx < -29) nx += 58;
          if (nz > 29) nz -= 58;
          if (nz < -29) nz += 58;
          arr[i * 3] = nx;
          arr[i * 3 + 1] = ny;
          arr[i * 3 + 2] = nz;
        }
        attr.needsUpdate = true;
      }
    }

    // 5. Summer Golden Sunlit Dust Motes
    if (dustRef.current) {
      dustRef.current.visible = summerAmt > 0.1;
      if (dustRef.current.visible) {
        dustRef.current.position.set(anchorX, 0, anchorZ);
        if (dustMatRef.current) dustMatRef.current.opacity = Math.min(0.45, summerAmt * 0.45);
        const attr = dustRef.current.geometry.attributes.position;
        const arr = attr.array;
        for (let i = 0; i < dustCount; i++) {
          const ph = dusts.phase[i];
          let ny = arr[i * 3 + 1] + Math.sin(t * 0.7 + ph) * 0.25 * dt;
          let nx = arr[i * 3] + Math.cos(t * 0.5 + ph) * 0.35 * dt - moveDx * 0.5;
          let nz = arr[i * 3 + 2] + Math.sin(t * 0.45 + ph) * 0.35 * dt - moveDz * 0.5;
          if (ny < 0.5) ny = 14;
          if (ny > 15) ny = 1;
          if (nx > 28) nx -= 56;
          if (nx < -28) nx += 56;
          if (nz > 28) nz -= 56;
          if (nz < -28) nz += 56;
          arr[i * 3] = nx;
          arr[i * 3 + 1] = ny;
          arr[i * 3 + 2] = nz;
        }
        attr.needsUpdate = true;
      }
    }

    // 6. Tire Water Spray (Monsoon Rain) & Powder Snow Wake (Winter Snow) Behind Rear Wheels
    if (disableWake && wakeRef.current) {
      wakeRef.current.visible = false;
    } else if (wakeRef.current && wakeMatRef.current) {
      const wakeStrength = Math.max(rainAmt, snowAmt);
      const cp = carPhysRef?.current;
      const spd = cp ? Math.abs(cp.speed || 0) : 0;
      const activeWake = wakeStrength > 0.12 && spd > 3.5;

      if (activeWake && cp) {
        wakeSpawnTimer.current += dt;
        if (wakeSpawnTimer.current > 0.045) {
          wakeSpawnTimer.current = 0;
          const sideX = Math.cos(cp.yaw);
          const sideZ = -Math.sin(cp.yaw);
          const fwdX = Math.sin(cp.yaw);
          const fwdZ = Math.cos(cp.yaw);
          const isBike = vehicleTypeRef?.current === "bike";
          const wheels = isBike ? [0] : [-0.86, 0.86];
          const rearDist = isBike ? 0.85 : 1.55;
          wheels.forEach((wheelSide) => {
            const p = wakePool.current[wakeCursor.current % wakePool.current.length];
            wakeCursor.current += 1;
            p.x = cp.x + sideX * wheelSide - fwdX * rearDist;
            p.y = cp.y + 0.25;
            p.z = cp.z + sideZ * wheelSide - fwdZ * rearDist;
            p.vx = -fwdX * spd * 0.12 + (Math.random() - 0.5) * 0.8;
            p.vy = 0.85 + Math.random() * 0.9;
            p.vz = -fwdZ * spd * 0.12 + (Math.random() - 0.5) * 0.8;
            p.life = 0;
            p.maxLife = 0.58 + Math.random() * 0.24;
            p.size = 0.45 + Math.min(1.0, spd * 0.028);
          });
        }
      }

      let anyVisible = false;
      wakePool.current.forEach((p, idx) => {
        if (p.life < p.maxLife && wakeStrength > 0.08) {
          anyVisible = true;
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const u = p.life / p.maxLife;
          const sc = p.size * (0.55 + u * 1.6) * Math.max(0.01, 1 - u * u);
          tmpDummy.position.set(p.x, p.y, p.z);
          tmpDummy.quaternion.copy(camera.quaternion);
          tmpDummy.scale.setScalar(sc);
          tmpDummy.updateMatrix();
        } else {
          tmpDummy.position.set(0, -100, 0);
          tmpDummy.scale.setScalar(0.001);
          tmpDummy.updateMatrix();
        }
        wakeRef.current.setMatrixAt(idx, tmpDummy.matrix);
      });
      wakeRef.current.visible = anyVisible;
      wakeRef.current.instanceMatrix.needsUpdate = true;
      wakeMatRef.current.color.set(snowAmt > rainAmt ? "#eef5fc" : "#cbd5e1");
      wakeMatRef.current.opacity = Math.min(0.42, wakeStrength * 0.38);
    }
  });

  return (
    <group>
      {/* Monsoon Slanted Rain Streaks */}
      <group ref={rainGroupRef} visible={false}>
        <lineSegments ref={rainLinesRef} geometry={rainGeo} frustumCulled={false}>
          <lineBasicMaterial
            ref={rainMatRef}
            color="#d8e3ee"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </lineSegments>
      </group>

      {/* Road & Plaza Rain Splash Ripples */}
      <instancedMesh
        ref={rippleMeshRef}
        args={[null, null, rippleCount]}
        visible={false}
        frustumCulled={false}
      >
        <planeGeometry args={[0.95, 0.95]} />
        <meshBasicMaterial
          ref={rippleMatRef}
          map={textures.ripple}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </instancedMesh>

      {/* 3-Layer Realistic Crystalline Winter Snowfall */}
      <points ref={snowFarRef} geometry={snowFar.geo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={snowFarMatRef}
          map={textures.flakeBokeh}
          color="#eef5fc"
          size={0.18}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
      <points ref={snowMidRef} geometry={snowMid.geo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={snowMidMatRef}
          map={textures.flakeDendrite}
          color="#ffffff"
          size={0.30}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
      <points ref={snowNearRef} geometry={snowNear.geo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={snowNearMatRef}
          map={textures.flakeStar}
          color="#ffffff"
          size={0.44}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      {/* Spring Blossom Petals */}
      <points ref={petalRef} geometry={petals.geo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={petalMatRef}
          map={textures.petal}
          color="#fce7f3"
          size={0.52}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      {/* Summer Sunlit Dust Motes */}
      <points ref={dustRef} geometry={dusts.geo} visible={false} frustumCulled={false}>
        <pointsMaterial
          ref={dustMatRef}
          map={textures.flakeBokeh}
          color="#fef08a"
          size={0.28}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      {/* Rear Wheel Rain Spray & Winter Snow Dust Wake */}
      <instancedMesh
        ref={wakeRef}
        args={[null, null, 18]}
        visible={false}
        frustumCulled={false}
      >
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial
          ref={wakeMatRef}
          map={textures.mist}
          color="#eef5fc"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
