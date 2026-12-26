import { Component, Suspense, memo, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import {
  HOME_GARAGE,
  ROAD_SAMPLES,
  START_SPAWN,
  WORLD_DESTINATIONS,
  WORLD_SKILLS,
  distanceToRoad,
  resolveWorldCollisions,
  sampleOpenWorldTerrainY,
  sampleVehicleGroundY,
} from "../../../constants/drivingWorldData";
import { SportsCar3D } from "./SportsCar3D";
import { Superbike3D } from "./Superbike3D";
import { DriverAvatar3D } from "./DriverAvatar3D";
import { OpenWorldTerrain } from "./OpenWorldTerrain";
import { InstancedWorldProps } from "./InstancedWorldProps";
import { DestinationDistricts } from "./DestinationDistricts";
import { HomeGarage3D } from "./HomeGarage3D";
import { WeatherEffects3D } from "./WeatherEffects3D";
import { WorldLivingLife3D } from "./WorldLivingLife3D";
import { Waterfall3D } from "../Waterfall3D";
import { SEASON_UNIFORMS, resetSeasonUniforms } from "./seasonalMaterial";
import { createSafeCsmManager } from "./csmManager";
import { VehicleReflectionProbe } from "./VehicleReflectionProbe";
import { VolumetricTireSmoke3D } from "./VolumetricTireSmoke3D";
import { PostFXPipeline, VolumetricSunShafts } from "./PostFXPipeline";

const SEASON_CYCLE = ["spring", "summer", "rain", "winter"];

const SEASON_LIGHT_CONFIG = {
  spring: {
    sun: new THREE.Color("#fff4dc"),
    sunDir: new THREE.Vector3(0.42, 0.62, -0.64).normalize(),
    sunInt: 2.6,
    shadowInt: 0.92,
    hemi: new THREE.Color("#b8def7"),
    hemiInt: 0.92,
    wind: 0.45,
  },
  summer: {
    sun: new THREE.Color("#ffd296"),
    sunDir: new THREE.Vector3(0.66, 0.36, -0.65).normalize(),
    sunInt: 2.75,
    shadowInt: 1.0,
    hemi: new THREE.Color("#f5dca8"),
    hemiInt: 0.82,
    wind: 0.35,
  },
  rain: {
    sun: new THREE.Color("#b6c6d8"),
    sunDir: new THREE.Vector3(0.28, 0.72, -0.58).normalize(),
    sunInt: 1.42,
    shadowInt: 0.38,
    hemi: new THREE.Color("#8899ad"),
    hemiInt: 0.94,
    wind: 1.0,
  },
  winter: {
    sun: new THREE.Color("#e8f1fb"),
    sunDir: new THREE.Vector3(-0.6, 0.34, -0.72).normalize(),
    sunInt: 2.15,
    shadowInt: 0.95,
    hemi: new THREE.Color("#d0e0f0"),
    hemiInt: 1.0,
    wind: 0.72,
  },
};

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Seasonal Cascaded Shadow Maps (CSM) + Dynamic Fill Lighting:
 * - High/Ultra/Medium: 3 texel-snapped CSM cascades covering crisp wheel/spoke shadows up close
 *   (0-24m) and full tree/building/mountain shadows far into the valley (220m), shifting sun angle,
 *   warmth, and penumbra softness dynamically per season!
 * - Low: lightweight single shadow-tracking directionalLight fallback.
 */
function DynamicSunLighting({ focusPosRef, seasonStateRef, graphicsQuality, csmRef }) {
  const { camera, scene } = useThree();
  const dirLightRef = useRef(null);
  const hemiRef = useRef(null);
  const targetObj = useMemo(() => new THREE.Object3D(), []);
  const tmpSunDir = useMemo(() => new THREE.Vector3(), []);
  const tmpSunCol = useMemo(() => new THREE.Color(), []);
  const scanTimerRef = useRef(0);

  const useCsm = graphicsQuality !== "low";
  const csmMapSize = graphicsQuality === "ultra" ? 2048 : graphicsQuality === "high" ? 1536 : 1024;

  useEffect(() => {
    if (!useCsm) {
      csmRef.current = null;
      return;
    }
    const mgr = createSafeCsmManager({
      camera,
      scene,
      cascades: 3,
      maxFar: 220,
      shadowMapSize: csmMapSize,
    });
    csmRef.current = mgr;
    mgr.scanScene();
    const tId = setTimeout(() => mgr.scanScene(), 350);
    return () => {
      clearTimeout(tId);
      if (csmRef.current === mgr) csmRef.current = null;
      mgr.dispose();
    };
  }, [camera, scene, useCsm, csmMapSize, csmRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = seasonStateRef?.current || { from: "spring", to: "spring", blend: 0, rain: 0, snow: 0 };
    const cfgA = SEASON_LIGHT_CONFIG[s.from] || SEASON_LIGHT_CONFIG.spring;
    const cfgB = SEASON_LIGHT_CONFIG[s.to] || cfgA;
    const k = s.blend || 0;

    tmpSunDir.lerpVectors(cfgA.sunDir, cfgB.sunDir, k).normalize();
    tmpSunCol.lerpColors(cfgA.sun, cfgB.sun, k);
    const sunInt = THREE.MathUtils.lerp(cfgA.sunInt, cfgB.sunInt, k);
    const shadowInt = THREE.MathUtils.lerp(cfgA.shadowInt, cfgB.shadowInt, k);
    const wind = THREE.MathUtils.lerp(cfgA.wind, cfgB.wind, k);

    // Sync shared GPU sun uniforms for sky dome, leaf translucency, clearcoat flake & volumetric smoke!
    SEASON_UNIFORMS.uSunDir.value.copy(tmpSunDir);
    SEASON_UNIFORMS.uSunColor.value.copy(tmpSunCol);
    SEASON_UNIFORMS.uSunIntensity.value = sunInt;
    SEASON_UNIFORMS.uWindStrength.value = wind;

    if (useCsm && csmRef.current) {
      csmRef.current.setSun(tmpSunDir, tmpSunCol, sunInt, shadowInt);
      scanTimerRef.current += dt;
      if (scanTimerRef.current > 1.2) {
        scanTimerRef.current = 0;
        csmRef.current.scanScene();
      }
    } else if (dirLightRef.current) {
      const fx = focusPosRef.current?.x || 0;
      const fz = focusPosRef.current?.z || 0;
      dirLightRef.current.position.set(
        fx + tmpSunDir.x * 78,
        tmpSunDir.y * 78,
        fz + tmpSunDir.z * 78
      );
      targetObj.position.set(fx, 0, fz);
      targetObj.updateMatrixWorld();
      dirLightRef.current.color.copy(tmpSunCol);
      dirLightRef.current.intensity = sunInt;
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(cfgA.hemi, cfgB.hemi, k);
      hemiRef.current.intensity = THREE.MathUtils.lerp(cfgA.hemiInt, cfgB.hemiInt, k);
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} color="#bae6fd" groundColor="#2c4732" intensity={0.95} />
      {!useCsm && (
        <>
          <primitive object={targetObj} />
          <directionalLight
            ref={dirLightRef}
            target={targetObj}
            position={[45, 52, -55]}
            intensity={2.6}
            castShadow={false}
          />
        </>
      )}
    </>
  );
}

/**
 * Core Simulation Loop (runs purely in refs at up to 60+ fps with zero per-frame React state renders).
 */
function SimulationController({
  experiencePhase,
  cameraView,
  paused,
  modalOpen,
  graphicsQuality,
  seasonMode,
  vehicleType = "car",
  activeDestId,
  activeSkill,
  autoTourActive,
  autoTourTargetIdx,
  gameComplete,
  collectedKeys,
  garageUnlocked,
  keysRef,
  dragOrbitRef,
  audioEngine,
  actionRef,
  onBoardingComplete,
  onReboardComplete,
  onExitComplete,
  onDestinationNearby,
  onDestinationArrive,
  onAutoTourArrived,
  onCollectKey,
  onNearHomeGarage,
  onParkedAtGarage,
  onActiveSkillChange,
  onHudTick,
  onReady,
}) {
  const { camera } = useThree();
  const carRef = useRef(null);
  const bikeRef = useRef(null);
  const bikeRiderRef = useRef(null);
  const avatarRef = useRef(null);
  const envMapRef = useRef(null);
  const csmRef = useRef(null);
  const vehicleTypeRef = useRef(vehicleType);
  useEffect(() => {
    vehicleTypeRef.current = vehicleType;
  }, [vehicleType]);

  const timeOfDayRef = useRef(0.18);
  const seasonStateRef = useRef({
    from: "spring",
    to: "spring",
    blend: 0,
    rain: 0,
    snow: 0,
    summer: 0,
    activeKey: "spring",
  });
  const focusPosRef = useRef(new THREE.Vector3(...START_SPAWN.carArrivalPos));

  useEffect(() => () => resetSeasonUniforms(), []);

  const carPhys = useRef({
    x: START_SPAWN.carStartPos[0],
    y: 0,
    z: START_SPAWN.carStartPos[2],
    yaw: START_SPAWN.carYaw,
    speed: 0,
    steer: 0,
    pitch: 0,
    roll: 0,
  });

  const walkerPhys = useRef({
    x: START_SPAWN.visitorPos[0],
    y: 0,
    z: START_SPAWN.visitorPos[2],
    yaw: -Math.PI / 2,
    speed: 0,
  });

  const telemetryRef = useRef({
    speedMs: 0,
    steerAngle: 0,
    doorOpen: 0,
    pitch: 0,
    roll: 0,
    suspBounce: 0,
    braking: false,
    reversing: false,
    occupied: false,
  });

  const avatarAnimRef = useRef({
    visible: true,
    sitAmount: 0,
    bikeAmount: 0,
    walkSpeed: 0,
    steerAngle: 0,
  });
  const bikeRiderAnimRef = useRef({
    visible: false,
    sitAmount: 0,
    bikeAmount: 1,
    walkSpeed: 0,
    steerAngle: 0,
  });

  const phaseTimeRef = useRef(0);
  const boardingDoneFiredRef = useRef(false);
  const boardingIgnFiredRef = useRef(false);
  const reboardDoneRef = useRef(false);
  const reboardIgnFiredRef = useRef(false);
  const reboardStartRef = useRef({ x: 0, z: 0, yaw: 0 });
  const exitDoneRef = useRef(false);
  const prevPhaseRef = useRef(experiencePhase);
  const camLookAtSmooth = useRef(new THREE.Vector3(...START_SPAWN.carArrivalPos));
  const lastHudEmitRef = useRef(0);
  const lastArrivalCooldownRef = useRef({});
  const nearbyDestRef = useRef(null);
  const nearbySkillRef = useRef(null);
  const readyFiredRef = useRef(false);
  const autoTourParkedRef = useRef(null);
  const autoTourStageRef = useRef("drive_road"); // "drive_road" | "pull_in" | "parked" | "back_out"
  const autoTourBackTimeRef = useRef(0);
  const garageOpenProgressRef = useRef(0);
  const nearHomeRef = useRef(false);
  const homeParkFiredRef = useRef(false);
  const lastCollisionRef = useRef(false);

  const destRoadEntryIndices = useMemo(
    () =>
      WORLD_DESTINATIONS.map((d) => distanceToRoad(d.roadPoint[0], d.roadPoint[1]).idx),
    []
  );
  const homeRoadEntryIdx = useMemo(
    () => distanceToRoad(HOME_GARAGE.roadPoint[0], HOME_GARAGE.roadPoint[1]).idx,
    []
  );

  // Set stage cleanly when Auto-Tour starts or advances to next destination
  useEffect(() => {
    autoTourParkedRef.current = null;
    autoTourBackTimeRef.current = 0;
    lastCollisionRef.current = false;
    const roadDist = distanceToRoad(carPhys.current.x, carPhys.current.z).dist;
    autoTourStageRef.current = roadDist > 6.5 ? "back_out" : "drive_road";
  }, [autoTourTargetIdx, autoTourActive]);

  useEffect(() => {
    if (!gameComplete) {
      homeParkFiredRef.current = false;
    }
  }, [gameComplete]);

  const garageUnlockedRef = useRef(garageUnlocked);
  useEffect(() => {
    garageUnlockedRef.current = garageUnlocked;
  }, [garageUnlocked]);

  // Smooth phase transition state reset
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = experiencePhase;
    phaseTimeRef.current = 0;

    if (experiencePhase === "boarding") {
      boardingDoneFiredRef.current = false;
      boardingIgnFiredRef.current = false;
      audioEngine?.playDoorLatch();
    }

    if (experiencePhase === "reboarding") {
      reboardDoneRef.current = false;
      reboardIgnFiredRef.current = false;
      const c = carPhys.current;
      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const dx = walkerPhys.current.x - c.x;
      const dz = walkerPhys.current.z - c.z;
      if (Math.hypot(dx, dz) > 9.0) {
        const safeWalkUp = resolveWorldCollisions(
          c.x + sideX * 4.5 - Math.sin(c.yaw) * 1.0,
          c.z + sideZ * 4.5 - Math.cos(c.yaw) * 1.0,
          0.8,
          garageUnlockedRef.current
        );
        reboardStartRef.current = {
          x: safeWalkUp.x,
          z: safeWalkUp.z,
          yaw: Math.atan2(c.x - safeWalkUp.x, c.z - safeWalkUp.z),
        };
        walkerPhys.current.x = reboardStartRef.current.x;
        walkerPhys.current.z = reboardStartRef.current.z;
      } else {
        reboardStartRef.current = {
          x: walkerPhys.current.x,
          z: walkerPhys.current.z,
          yaw: walkerPhys.current.yaw,
        };
      }
      audioEngine?.playDoorLatch();
    }

    if (experiencePhase === "exiting") {
      exitDoneRef.current = false;
      audioEngine?.playDoorLatch();
    }

    if (experiencePhase === "on_foot" && prev !== "on_foot" && prev !== "exiting") {
      // Place Ashis cleanly next to the driver side door when entering on_foot directly from welcome/cockpit
      const c = carPhys.current;
      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const rawSpawnX = c.x + sideX * 1.95;
      const rawSpawnZ = c.z + sideZ * 1.95;
      const safeSpawn = resolveWorldCollisions(rawSpawnX, rawSpawnZ, 0.75, garageUnlockedRef.current);
      walkerPhys.current.x = safeSpawn.x;
      walkerPhys.current.z = safeSpawn.z;
      walkerPhys.current.y = sampleOpenWorldTerrainY(safeSpawn.x, safeSpawn.z);
      walkerPhys.current.yaw = c.yaw;
      if (prev === "driving") {
        audioEngine?.playDoorLatch();
      }
    }

    if (experiencePhase === "driving" && prev === "on_foot") {
      audioEngine?.playDoorLatch();
      audioEngine?.playIgnition();
    }
  }, [experiencePhase, audioEngine]);

  // Expose imperative Reset & Fast-Travel actions to HUD
  useEffect(() => {
    actionRef.current = {
      resetCar: () => {
        carPhys.current.x = START_SPAWN.carArrivalPos[0];
        carPhys.current.z = START_SPAWN.carArrivalPos[2];
        carPhys.current.y = sampleVehicleGroundY(
          START_SPAWN.carArrivalPos[0],
          START_SPAWN.carArrivalPos[2]
        );
        carPhys.current.yaw = START_SPAWN.carYaw;
        carPhys.current.speed = 0;
        carPhys.current.steer = 0;
        homeParkFiredRef.current = false;
        dragOrbitRef.current.yawOffset = 0;
        dragOrbitRef.current.pitchOffset = 0.16;
      },
      teleportTo: (destId) => {
        const dest = WORLD_DESTINATIONS.find((d) => d.id === destId);
        if (!dest) return;
        const targetX = dest.stopPos[0];
        const targetZ = dest.stopPos[2];
        const yawToBldg = Math.atan2(
          dest.buildingPos[0] - targetX,
          dest.buildingPos[2] - targetZ
        );
        carPhys.current.x = targetX;
        carPhys.current.z = targetZ;
        carPhys.current.y = sampleVehicleGroundY(targetX, targetZ);
        carPhys.current.yaw = yawToBldg;
        carPhys.current.speed = 0;
        carPhys.current.steer = 0;
        walkerPhys.current.x = targetX + Math.cos(yawToBldg) * 2.1;
        walkerPhys.current.z = targetZ - Math.sin(yawToBldg) * 2.1;
        walkerPhys.current.y = sampleOpenWorldTerrainY(walkerPhys.current.x, walkerPhys.current.z);
        walkerPhys.current.yaw = yawToBldg;
        dragOrbitRef.current.yawOffset = 0;
        dragOrbitRef.current.pitchOffset = 0.16;
        lastArrivalCooldownRef.current[destId] = performance.now();
      },
      teleportToHome: () => {
        const targetX = HOME_GARAGE.drivewayPos[0];
        const targetZ = HOME_GARAGE.drivewayPos[2] + 3.0;
        const yawToGarage = Math.PI;
        carPhys.current.x = targetX;
        carPhys.current.z = targetZ;
        carPhys.current.y = sampleVehicleGroundY(targetX, targetZ);
        carPhys.current.yaw = yawToGarage;
        carPhys.current.speed = 0;
        carPhys.current.steer = 0;
        walkerPhys.current.x = targetX + 2.2;
        walkerPhys.current.z = targetZ;
        walkerPhys.current.y = sampleOpenWorldTerrainY(walkerPhys.current.x, walkerPhys.current.z);
        walkerPhys.current.yaw = yawToGarage;
        homeParkFiredRef.current = false;
        dragOrbitRef.current.yawOffset = 0;
        dragOrbitRef.current.pitchOffset = 0.18;
      },
      parkInGarage: () => {
        const parkX = HOME_GARAGE.garageParkPos[0];
        const parkZ = HOME_GARAGE.garageParkPos[2];
        carPhys.current.x = parkX;
        carPhys.current.z = parkZ;
        carPhys.current.y = sampleVehicleGroundY(parkX, parkZ);
        carPhys.current.yaw = Math.PI;
        carPhys.current.speed = 0;
        carPhys.current.steer = 0;
        homeParkFiredRef.current = true;
        dragOrbitRef.current.yawOffset = 0.25;
        dragOrbitRef.current.pitchOffset = 0.22;
        audioEngine?.playGarageUnlock();
        onParkedAtGarage?.();
      },
    };
  }, [actionRef, audioEngine, dragOrbitRef, onParkedAtGarage]);

  useFrame((state, delta) => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady?.();
    }

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    phaseTimeRef.current += dt;

    // 1. Update Season Cycle (Spring Sun -> Golden Summer -> Monsoon Rain -> Winter Snow)
    const st = seasonStateRef.current;
    if (seasonMode === "auto") {
      const cyclePos = (t / 26) % SEASON_CYCLE.length;
      const idxA = Math.floor(cyclePos) % SEASON_CYCLE.length;
      const idxB = (idxA + 1) % SEASON_CYCLE.length;
      const frac = cyclePos - Math.floor(cyclePos);
      // Spend ~65% cleanly inside each season, then ~35% smoothly blending to next season
      const blend = frac < 0.65 ? 0 : THREE.MathUtils.smoothstep(frac, 0.65, 1.0);
      st.from = SEASON_CYCLE[idxA];
      st.to = SEASON_CYCLE[idxB];
      st.blend = blend;
      st.activeKey = blend > 0.5 ? st.to : st.from;
    } else {
      st.from = st.activeKey || seasonMode;
      st.to = seasonMode;
      st.blend = THREE.MathUtils.lerp(st.blend, 1, 1 - Math.exp(-2.4 * dt));
      if (st.blend > 0.98) {
        st.from = seasonMode;
        st.blend = 0;
      }
      st.activeKey = seasonMode;
    }
    const targetRain = (st.from === "rain" ? 1 - st.blend : 0) + (st.to === "rain" ? st.blend : 0);
    const targetSnow = (st.from === "winter" ? 1 - st.blend : 0) + (st.to === "winter" ? st.blend : 0);
    const targetSummer = (st.from === "summer" ? 1 - st.blend : 0) + (st.to === "summer" ? st.blend : 0);
    st.rain = THREE.MathUtils.lerp(st.rain, targetRain, 1 - Math.exp(-2.6 * dt));
    st.snow = THREE.MathUtils.lerp(st.snow, targetSnow, 1 - Math.exp(-2.2 * dt));
    st.summer = THREE.MathUtils.lerp(st.summer, targetSummer, 1 - Math.exp(-2.2 * dt));

    // Sync shared GPU seasonal uniforms once per frame (updates terrain, road, foliage, roofs, rocks & car!)
    SEASON_UNIFORMS.uSnow.value = st.snow;
    SEASON_UNIFORMS.uRain.value = st.rain;
    SEASON_UNIFORMS.uSummer.value = st.summer;
    SEASON_UNIFORMS.uTime.value = t;

    timeOfDayRef.current = THREE.MathUtils.lerp(
      timeOfDayRef.current,
      st.rain * 0.58 + st.snow * 0.24 + (st.activeKey === "summer" ? 0.16 : 0.12),
      1 - Math.exp(-2 * dt)
    );

    if (paused) {
      audioEngine?.setPaused(true);
      return;
    }
    audioEngine?.setPaused(false);

    const c = carPhys.current;
    const w = walkerPhys.current;
    const keys = keysRef.current;
    const orb = dragOrbitRef.current;
    const tel = telemetryRef.current;

    // 1b. Smart Home Garage Proximity & Roll-Up Door Animation
    const carHomeDist = Math.hypot(c.x - HOME_GARAGE.drivewayPos[0], c.z - HOME_GARAGE.drivewayPos[2]);
    const walkerHomeDist = Math.hypot(w.x - HOME_GARAGE.drivewayPos[0], w.z - HOME_GARAGE.drivewayPos[2]);
    const activeHomeDist = experiencePhase === "on_foot" ? walkerHomeDist : carHomeDist;
    const isNearHomeNow =
      (experiencePhase === "driving" ||
        experiencePhase === "on_foot" ||
        experiencePhase === "reboarding" ||
        experiencePhase === "exiting") &&
      activeHomeDist < HOME_GARAGE.triggerRadius + 2;

    if (isNearHomeNow !== nearHomeRef.current) {
      nearHomeRef.current = isNearHomeNow;
      onNearHomeGarage?.(isNearHomeNow);
    }

    const wantDoorOpen = garageUnlocked && (isNearHomeNow || gameComplete);
    garageOpenProgressRef.current = THREE.MathUtils.lerp(
      garageOpenProgressRef.current,
      wantDoorOpen ? 1 : 0,
      1 - Math.exp(-4.4 * dt)
    );

    // 2. Act-based Choreography & Simulation
    if (experiencePhase === "welcome") {
      // Smooth car arrival cruise from -64 to -12 along boulevard
      const progress = Math.min(1, phaseTimeRef.current / 3.4);
      const eased = 1 - Math.pow(1 - progress, 3);
      const prevX = c.x;
      c.x = THREE.MathUtils.lerp(START_SPAWN.carStartPos[0], START_SPAWN.carArrivalPos[0], eased);
      c.z = START_SPAWN.carArrivalPos[2];
      c.y = sampleOpenWorldTerrainY(c.x, c.z) + 0.048;
      c.yaw = START_SPAWN.carYaw;
      c.speed = (c.x - prevX) / Math.max(dt, 0.001);

      const brakingNose = progress > 0.65 && progress < 0.98 ? 0.018 * Math.sin(((progress - 0.65) / 0.33) * Math.PI) : 0;
      tel.speedMs = c.speed;
      tel.pitch = brakingNose;
      tel.roll = 0;
      tel.doorOpen = 0;
      tel.braking = progress > 0.6 && progress < 0.99;
      tel.occupied = false;

      // Ashis waits politely on road shoulder greeting visitor
      w.x = START_SPAWN.visitorPos[0];
      w.z = START_SPAWN.visitorPos[2];
      w.y = sampleOpenWorldTerrainY(w.x, w.z);
      w.yaw = Math.atan2(c.x - w.x, c.z - w.z);
      avatarAnimRef.current = { visible: true, sitAmount: 0, walkSpeed: 0, steerAngle: 0 };

      // Aim lookAt slightly higher so the open car sits cleanly in center-lower hero view below top UI
      focusPosRef.current.set(c.x * 0.52 + w.x * 0.48, c.y + 1.65, c.z);
      const camYaw = orb.yawOffset;
      const targetCamPos = new THREE.Vector3(
        w.x + 3.6 * Math.sin(camYaw) + 2.5,
        c.y + 1.75 + orb.pitchOffset * 1.9,
        c.z + 7.2 * Math.cos(camYaw)
      );
      camera.position.lerp(targetCamPos, 1 - Math.exp(-5 * dt));
      camLookAtSmooth.current.lerp(focusPosRef.current, 1 - Math.exp(-6 * dt));
      camera.lookAt(camLookAtSmooth.current);
      audioEngine?.updateTelemetry({ activeCar: false, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });
    } else if (experiencePhase === "boarding") {
      // Animated: door swings wide -> Ashis walks to car & sits inside -> camera glides into driver's seat -> door shuts
      const p = Math.min(1, phaseTimeRef.current / 2.75);
      const doorCurve = p < 0.72 ? THREE.MathUtils.smoothstep(p, 0.02, 0.25) : 1 - THREE.MathUtils.smoothstep(p, 0.72, 0.95);
      tel.doorOpen = doorCurve;
      tel.speedMs = 0;
      tel.braking = true;
      tel.occupied = p > 0.4;

      if (p > 0.74 && !boardingIgnFiredRef.current) {
        boardingIgnFiredRef.current = true;
        audioEngine?.playIgnition();
      }

      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const fwdX = Math.sin(c.yaw);
      const fwdZ = Math.cos(c.yaw);

      // Stand outside left door (+2.2 side) -> step beside sill (+0.42) -> slide into seat
      const stepIn = THREE.MathUtils.smoothstep(p, 0.14, 0.52);
      const sitIn = THREE.MathUtils.smoothstep(p, 0.45, 0.76);
      w.x = c.x + sideX * THREE.MathUtils.lerp(2.2, 0.42, stepIn) - fwdX * (0.22 * sitIn);
      w.z = c.z + sideZ * THREE.MathUtils.lerp(2.2, 0.42, stepIn) - fwdZ * (0.22 * sitIn);
      w.y = c.y + 0.02;
      const doorFaceYaw = c.yaw - Math.PI * 0.5;
      const yawDelta = Math.atan2(Math.sin(c.yaw - doorFaceYaw), Math.cos(c.yaw - doorFaceYaw));
      w.yaw = doorFaceYaw + yawDelta * sitIn;

      avatarAnimRef.current = {
        visible: p < 0.84,
        sitAmount: sitIn,
        walkSpeed: stepIn > 0.04 && sitIn < 0.5 ? 2.8 : 0,
        steerAngle: 0,
      };

      // Smooth cinematic sweep from exterior over-shoulder view into driver eye line
      const sweep = THREE.MathUtils.smoothstep(p, 0.25, 0.92);
      const extPos = new THREE.Vector3(c.x + sideX * 3.1 - fwdX * 1.9, c.y + 1.55, c.z + sideZ * 3.1 - fwdZ * 1.9);
      const eyePos = new THREE.Vector3(c.x + sideX * 0.42 - fwdX * 0.16, c.y + 1.07, c.z + sideZ * 0.42 - fwdZ * 0.16);
      const lookExt = new THREE.Vector3(c.x + fwdX * 0.6, c.y + 1.0, c.z + fwdZ * 0.6);
      const lookInt = new THREE.Vector3(c.x + fwdX * 12 + sideX * 0.42, c.y + 0.92, c.z + fwdZ * 12 + sideZ * 0.42);

      camera.position.lerpVectors(extPos, eyePos, sweep);
      camLookAtSmooth.current.lerpVectors(lookExt, lookInt, sweep);
      camera.lookAt(camLookAtSmooth.current);
      focusPosRef.current.set(c.x, c.y, c.z);

      if (p >= 1 && !boardingDoneFiredRef.current) {
        boardingDoneFiredRef.current = true;
        onBoardingComplete?.();
      }
      audioEngine?.updateTelemetry({ activeCar: p > 0.72, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });
    } else if (experiencePhase === "reboarding") {
      // Pressing E while on foot: walks smoothly up to driver door -> swings door open -> sits down -> closes door
      const p = Math.min(1, phaseTimeRef.current / 2.05);
      const doorCurve =
        p < 0.74
          ? THREE.MathUtils.smoothstep(p, 0.04, 0.34)
          : 1 - THREE.MathUtils.smoothstep(p, 0.74, 0.98);
      tel.doorOpen = doorCurve;
      tel.speedMs = 0;
      tel.braking = true;
      tel.occupied = p > 0.72;

      if (p > 0.8 && !reboardIgnFiredRef.current) {
        reboardIgnFiredRef.current = true;
        audioEngine?.playIgnition();
      }

      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const fwdX = Math.sin(c.yaw);
      const fwdZ = Math.cos(c.yaw);

      const sillX = c.x + sideX * 1.9 - fwdX * 0.25;
      const sillZ = c.z + sideZ * 1.9 - fwdZ * 0.25;
      const seatX = c.x + sideX * 0.42 - fwdX * 0.22;
      const seatZ = c.z + sideZ * 0.42 - fwdZ * 0.22;

      const st = reboardStartRef.current;
      const approach = THREE.MathUtils.smoothstep(p, 0.0, 0.42);
      const stepIn = THREE.MathUtils.smoothstep(p, 0.42, 0.68);
      const sitIn = THREE.MathUtils.smoothstep(p, 0.56, 0.8);

      if (p < 0.42) {
        const startSideDot = (st.x - c.x) * sideX + (st.z - c.z) * sideZ;
        const arcBias = startSideDot < -0.2 ? Math.sin(approach * Math.PI) * -2.6 : 0;
        const nx = THREE.MathUtils.lerp(st.x, sillX, approach) + fwdX * arcBias;
        const nz = THREE.MathUtils.lerp(st.z, sillZ, approach) + fwdZ * arcBias;
        const dx = nx - w.x;
        const dz = nz - w.z;
        const walkYaw = Math.hypot(dx, dz) > 0.002 ? Math.atan2(dx, dz) : Math.atan2(sillX - st.x, sillZ - st.z);
        w.x = nx;
        w.z = nz;
        w.y = sampleOpenWorldTerrainY(w.x, w.z);
        const wd = Math.atan2(Math.sin(walkYaw - w.yaw), Math.cos(walkYaw - w.yaw));
        w.yaw += wd * Math.min(1, dt * 10);
        avatarAnimRef.current = { visible: true, sitAmount: 0, walkSpeed: 3.1, steerAngle: 0 };
      } else {
        w.x = THREE.MathUtils.lerp(sillX, seatX, stepIn);
        w.z = THREE.MathUtils.lerp(sillZ, seatZ, stepIn);
        w.y = c.y;
        const doorFaceYaw = c.yaw - Math.PI * 0.5;
        const yawDelta = Math.atan2(Math.sin(c.yaw - doorFaceYaw), Math.cos(c.yaw - doorFaceYaw));
        w.yaw = doorFaceYaw + yawDelta * sitIn;
        avatarAnimRef.current = {
          visible: p < 0.84,
          sitAmount: sitIn,
          walkSpeed: stepIn < 0.65 ? 2.2 : 0,
          steerAngle: 0,
        };
      }

      const camSweep = THREE.MathUtils.smoothstep(p, 0.25, 0.96);
      const sideCam = new THREE.Vector3(
        c.x + sideX * 4.4 - fwdX * 2.6,
        c.y + 2.1,
        c.z + sideZ * 4.4 - fwdZ * 2.6
      );
      const chaseCam = new THREE.Vector3(
        c.x - fwdX * orb.distance,
        c.y + Math.sin(0.18) * orb.distance + 1.35,
        c.z - fwdZ * orb.distance
      );
      camera.position.lerpVectors(sideCam, chaseCam, camSweep);
      camLookAtSmooth.current.lerp(new THREE.Vector3(c.x, c.y + 1.05, c.z), 1 - Math.exp(-8 * dt));
      camera.lookAt(camLookAtSmooth.current);
      focusPosRef.current.set(c.x, c.y, c.z);

      if (p >= 1 && !reboardDoneRef.current) {
        reboardDoneRef.current = true;
        onReboardComplete?.();
      }
      audioEngine?.updateTelemetry({ activeCar: p > 0.78, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });
    } else if (experiencePhase === "exiting") {
      // Pressing E while inside: stops car -> opens door -> Ashis steps out beside door -> closes door
      const p = Math.min(1, phaseTimeRef.current / 1.35);
      c.speed *= Math.exp(-10 * dt);
      const doorCurve =
        p < 0.72
          ? THREE.MathUtils.smoothstep(p, 0.02, 0.32)
          : 1 - THREE.MathUtils.smoothstep(p, 0.74, 0.98);
      tel.doorOpen = doorCurve;
      tel.speedMs = c.speed;
      tel.braking = true;
      tel.occupied = p < 0.35;

      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const fwdX = Math.sin(c.yaw);
      const fwdZ = Math.cos(c.yaw);

      const stepOut = THREE.MathUtils.smoothstep(p, 0.2, 0.72);
      const standUp = THREE.MathUtils.smoothstep(p, 0.22, 0.62);

      const seatX = c.x + sideX * 0.42 - fwdX * 0.22;
      const seatZ = c.z + sideZ * 0.42 - fwdZ * 0.22;
      const rawOutX = c.x + sideX * 1.98;
      const rawOutZ = c.z + sideZ * 1.98;
      const safeOut = resolveWorldCollisions(rawOutX, rawOutZ, 0.75, garageUnlockedRef.current);

      w.x = THREE.MathUtils.lerp(seatX, safeOut.x, stepOut);
      w.z = THREE.MathUtils.lerp(seatZ, safeOut.z, stepOut);
      w.y = sampleOpenWorldTerrainY(w.x, w.z);
      const outYaw = c.yaw + Math.PI * 0.5;
      const yawDelta = Math.atan2(Math.sin(outYaw - c.yaw), Math.cos(outYaw - c.yaw));
      w.yaw = c.yaw + yawDelta * standUp;

      avatarAnimRef.current = {
        visible: p > 0.14,
        sitAmount: 1 - standUp,
        walkSpeed: stepOut > 0.2 && stepOut < 0.95 ? 2.4 : 0,
        steerAngle: 0,
      };

      const desiredExitCam = new THREE.Vector3(
        c.x + sideX * 4.8 - fwdX * 2.4,
        c.y + 2.35,
        c.z + sideZ * 4.8 - fwdZ * 2.4
      );
      camera.position.lerp(desiredExitCam, 1 - Math.exp(-7 * dt));
      camLookAtSmooth.current.lerp(new THREE.Vector3(w.x, w.y + 1.15, w.z), 1 - Math.exp(-8 * dt));
      camera.lookAt(camLookAtSmooth.current);
      focusPosRef.current.set(w.x, w.y, w.z);

      if (p >= 1 && !exitDoneRef.current) {
        exitDoneRef.current = true;
        audioEngine?.playDoorLatch();
        onExitComplete?.();
      }
      audioEngine?.updateTelemetry({ activeCar: false, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });
    } else if (experiencePhase === "cockpit_ready") {
      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);
      const fwdX = Math.sin(c.yaw);
      const fwdZ = Math.cos(c.yaw);
      tel.doorOpen = 0;
      tel.occupied = true;
      avatarAnimRef.current.visible = false;

      // Stay seated at driver eye line, free look around dashboard/windshield via mouse drag
      const lookYaw = THREE.MathUtils.clamp(orb.yawOffset, -1.75, 1.75);
      const lookPitch = THREE.MathUtils.clamp(orb.pitchOffset - 0.16, -0.35, 0.55);
      const viewYaw = c.yaw + lookYaw;

      camera.position.set(c.x + sideX * 0.42 - fwdX * 0.16, c.y + 1.07, c.z + sideZ * 0.42 - fwdZ * 0.16);
      camera.lookAt(
        camera.position.x + Math.sin(viewYaw) * Math.cos(lookPitch) * 10,
        camera.position.y + Math.sin(lookPitch) * 10,
        camera.position.z + Math.cos(viewYaw) * Math.cos(lookPitch) * 10
      );
      focusPosRef.current.set(c.x, c.y, c.z);
      audioEngine?.updateTelemetry({ activeCar: true, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });
    } else if (experiencePhase === "driving") {
      const isBike = vehicleTypeRef.current === "bike";
      avatarAnimRef.current.visible = !isBike && cameraView !== "cockpit";
      avatarAnimRef.current.sitAmount = isBike ? 0 : 1;
      avatarAnimRef.current.bikeAmount = 0;
      bikeRiderAnimRef.current.visible = isBike && cameraView !== "cockpit";
      bikeRiderAnimRef.current.sitAmount = 0;
      bikeRiderAnimRef.current.bikeAmount = 1;
      bikeRiderAnimRef.current.steerAngle = c.steer;
      tel.doorOpen = 0;
      tel.occupied = true;

      // Driving inputs (Manual keyboard/touch OR Autonomous Auto-Tour)
      let throttle = modalOpen || gameComplete ? 0 : keys.forward ? 1 : 0;
      let brakeRev = modalOpen || gameComplete ? 0 : keys.backward ? 1 : 0;
      let handbrake = modalOpen || gameComplete ? true : Boolean(keys.handbrake);
      let steerInput = modalOpen || gameComplete ? 0 : (keys.left ? 1 : 0) - (keys.right ? 1 : 0);

      if (autoTourActive && !modalOpen && !gameComplete) {
        const isHomeLeg = autoTourTargetIdx >= WORLD_DESTINATIONS.length;
        const idx = isHomeLeg ? WORLD_DESTINATIONS.length : autoTourTargetIdx;
        const targetDest = isHomeLeg ? null : WORLD_DESTINATIONS[idx];
        const targetId = isHomeLeg ? "home_garage" : targetDest?.id;
        const stopPos = isHomeLeg ? HOME_GARAGE.garageParkPos : targetDest?.stopPos;
        const entryIdx = isHomeLeg ? homeRoadEntryIdx : destRoadEntryIndices[idx];

        if (targetId && stopPos && autoTourParkedRef.current !== targetId) {
          const curRoad = distanceToRoad(c.x, c.z);
          const sampleCount = ROAD_SAMPLES.length;
          const stepsAhead = (entryIdx - curRoad.idx + sampleCount) % sampleCount;
          const distToStop = Math.hypot(stopPos[0] - c.x, stopPos[2] - c.z);
          const arriveThreshold = isHomeLeg ? 2.4 : 3.8;

          // Stage 1: Properly reverse just far enough onto the road edge without backing off the far side
          if (autoTourStageRef.current === "back_out") {
            autoTourBackTimeRef.current += dt;
            const curSample = ROAD_SAMPLES[curRoad.idx];
            const aheadSample = ROAD_SAMPLES[(curRoad.idx + 6) % sampleCount];
            const roadHeading = Math.atan2(aheadSample.tx, aheadSample.tz);
            const errForward = Math.atan2(
              Math.sin(roadHeading - c.yaw),
              Math.cos(roadHeading - c.yaw)
            );
            const toRoadX = curSample.x - c.x;
            const toRoadZ = curSample.z - c.z;
            const fwdDotRoad = Math.sin(c.yaw) * toRoadX + Math.cos(c.yaw) * toRoadZ;

            if (
              curRoad.dist <= 5.8 ||
              (autoTourBackTimeRef.current > 0.25 && lastCollisionRef.current) ||
              (autoTourBackTimeRef.current > 0.5 && fwdDotRoad >= -0.35) ||
              autoTourBackTimeRef.current > 1.85
            ) {
              autoTourStageRef.current = "drive_road";
              throttle = 0.45;
              brakeRev = 0;
              handbrake = false;
              steerInput = THREE.MathUtils.clamp(errForward * 2.2, -1, 1);
            } else {
              // Gentle reverse (-6.0 m/s) while swinging nose smoothly toward clockwise highway
              throttle = 0;
              brakeRev = c.speed > -6.0 ? 1 : 0;
              handbrake = false;
              steerInput =
                Math.abs(errForward) > 0.2
                  ? -Math.sign(errForward) * THREE.MathUtils.clamp(Math.abs(errForward) * 1.35, 0.35, 0.9)
                  : 0;
            }
          } else {
            // Promote to "pull_in" when reaching (or just past) the highway turnout / home driveway entrance
            const justPassedEntry = stepsAhead > sampleCount - 8;
            if (
              autoTourStageRef.current === "drive_road" &&
              (stepsAhead <= 5 || justPassedEntry || distToStop < 26)
            ) {
              autoTourStageRef.current = "pull_in";
            }

            if (autoTourStageRef.current === "pull_in" && distToStop < arriveThreshold) {
              throttle = 0;
              brakeRev = 0;
              handbrake = true;
              steerInput = 0;
              c.speed = 0;
              autoTourStageRef.current = "parked";
              autoTourParkedRef.current = targetId;
              if (isHomeLeg) {
                if (!homeParkFiredRef.current) {
                  homeParkFiredRef.current = true;
                  audioEngine?.playGarageUnlock();
                  onParkedAtGarage?.();
                }
              } else {
                onCollectKey?.(targetDest.id);
                audioEngine?.playArrivalChime();
                onAutoTourArrived?.(targetDest, idx);
              }
            } else {
              const pullingIn = autoTourStageRef.current === "pull_in";
              let aimX;
              let aimZ;
              if (pullingIn && isHomeLeg && c.z > HOME_GARAGE.drivewayPos[2] + 1.0) {
                // Center onto straight Home Driveway before entering the open garage bay
                aimX = HOME_GARAGE.drivewayPos[0];
                aimZ = HOME_GARAGE.drivewayPos[2] - 2.0;
              } else if (pullingIn) {
                aimX = stopPos[0];
                aimZ = stopPos[2];
              } else if (curRoad.dist > 8.0) {
                // Exit plaza cleanly onto nearest asphalt sample before merging into traffic lane
                aimX = ROAD_SAMPLES[curRoad.idx].x;
                aimZ = ROAD_SAMPLES[curRoad.idx].z;
              } else {
                const lookIdx = (curRoad.idx + 4) % sampleCount;
                aimX = ROAD_SAMPLES[lookIdx].x;
                aimZ = ROAD_SAMPLES[lookIdx].z;
              }

              const desiredYaw = Math.atan2(aimX - c.x, aimZ - c.z);
              const yawErr = Math.atan2(
                Math.sin(desiredYaw - c.yaw),
                Math.cos(desiredYaw - c.yaw)
              );
              steerInput = THREE.MathUtils.clamp(yawErr * 2.4, -1, 1);

              const targetSpeed = pullingIn
                ? THREE.MathUtils.clamp(distToStop * 0.68, 4.2, 13.5)
                : Math.abs(yawErr) > 0.55
                  ? 8.5
                  : Math.abs(yawErr) > 0.25
                    ? 16.5
                    : 25.5;

              if (c.speed < targetSpeed - 0.5) {
                throttle = 1;
                brakeRev = 0;
                handbrake = false;
              } else if (c.speed > targetSpeed + 1.5) {
                throttle = 0;
                brakeRev = 1;
                handbrake = false;
              } else {
                throttle = 0.22;
                brakeRev = 0;
                handbrake = false;
              }
            }
          }
        }
      }

      // Vehicle dynamics: GT Supercar vs 1000cc Sport Superbike
      const maxSteer = isBike ? 0.56 : 0.52;
      const targetSteer = steerInput * maxSteer;
      c.steer = THREE.MathUtils.lerp(c.steer, targetSteer, 1 - Math.exp(-(isBike ? 11 : 8.5) * dt));

      // Acceleration, natural rolling friction, brake & reverse
      const prevSpeed = c.speed;
      if (throttle > 0) {
        c.speed += (isBike ? 29.0 : 20.5) * throttle * dt;
      }
      if (brakeRev > 0) {
        if (c.speed > 0.8) {
          c.speed -= (isBike ? 38 : 34) * dt;
        } else {
          c.speed -= (isBike ? 7.5 : 12) * dt;
        }
      }
      if (handbrake) {
        c.speed *= Math.exp(-5.8 * dt);
      } else if (!throttle && !brakeRev) {
        c.speed *= Math.exp(-1.15 * dt);
      }

      // Check destination proximity + collect section Key + optional gentle arrival slow-down (only in manual mode)
      const { activeDest, nearbyDest } = evaluateDestinationProximity(
        c.x,
        c.z,
        lastArrivalCooldownRef.current
      );
      if (nearbyDest) {
        onCollectKey?.(nearbyDest.id);
      }
      if (nearbyDest?.id !== nearbyDestRef.current?.id) {
        nearbyDestRef.current = nearbyDest;
        onDestinationNearby?.(nearbyDest);
      }
      if (activeDest && !autoTourActive) {
        lastArrivalCooldownRef.current[activeDest.id] = performance.now();
        onCollectKey?.(activeDest.id);
        audioEngine?.playArrivalChime();
        onDestinationArrive?.(activeDest);
        // Gentle cruise assist slowdown on arrival (does NOT block throttle)
        if (!throttle && c.speed > 6.5) {
          c.speed = Math.min(c.speed, 7.5);
        }
      }

      // Check Manual Home Garage Parking (only allowed when all 7 section keys are collected!)
      if (!autoTourActive && !gameComplete && garageUnlocked && !homeParkFiredRef.current) {
        const distToBay = Math.hypot(
          c.x - HOME_GARAGE.garageParkPos[0],
          c.z - HOME_GARAGE.garageParkPos[2]
        );
        if (distToBay < 3.4) {
          c.speed = 0;
          homeParkFiredRef.current = true;
          audioEngine?.playGarageUnlock();
          onParkedAtGarage?.();
        }
      }

      c.speed = THREE.MathUtils.clamp(c.speed, isBike ? -7.0 : -11.5, isBike ? 52.0 : 38.0);
      if (Math.abs(c.speed) < 0.04 && !throttle && !brakeRev) c.speed = 0;

      // Bicycle kinematic steering (handles forward & reverse realistically)
      const speedNorm = Math.min(1, Math.abs(c.speed) / 4.5);
      const speedAtten = 1 / (1 + Math.abs(c.speed) * (isBike ? 0.022 : 0.025));
      const yawRate = c.steer * (isBike ? 2.38 : 1.95) * speedNorm * speedAtten * (c.speed >= -0.05 ? 1 : -1);
      c.yaw += yawRate * dt;

      const fwdX = Math.sin(c.yaw);
      const fwdZ = Math.cos(c.yaw);
      const sideX = Math.cos(c.yaw);
      const sideZ = -Math.sin(c.yaw);

      const rawNextX = c.x + fwdX * c.speed * dt;
      const rawNextZ = c.z + fwdZ * c.speed * dt;
      const resolved = resolveWorldCollisions(rawNextX, rawNextZ, isBike ? 1.05 : 2.05, garageUnlocked);
      lastCollisionRef.current = resolved.collided;
      c.x = resolved.x;
      c.z = resolved.z;
      if (resolved.collided) {
        const dot = fwdX * resolved.hitNx + fwdZ * resolved.hitNz;
        if ((c.speed > 0 && dot < 0) || (c.speed < 0 && dot > 0)) {
          c.speed *= 0.25;
        }
      }

      // Ground terrain elevation (plus smooth pavement deck ramp) & slope alignment
      c.y = sampleVehicleGroundY(c.x, c.z);
      const roadMetric = distanceToRoad(c.x, c.z);
      const yF = sampleOpenWorldTerrainY(c.x + fwdX * 1.6, c.z + fwdZ * 1.6);
      const yB = sampleOpenWorldTerrainY(c.x - fwdX * 1.6, c.z - fwdZ * 1.6);
      const slopePitch = Math.atan2(yB - yF, 3.2);

      // Single clean pitch path (slope on root, dynamic squat/dive smoothed inside chassis/bike!)
      const accel = (c.speed - prevSpeed) / Math.max(dt, 0.001);
      const targetDynPitch = THREE.MathUtils.clamp(-accel * (isBike ? 0.0028 : 0.0022), -0.055, 0.055);
      // Motorcycle leans INWARD into turns (negative Z under +Z fwd / +X left YXZ); car rolls slightly outward
      const targetDynRoll = isBike
        ? THREE.MathUtils.clamp(-c.steer * c.speed * 0.0155, -0.58, 0.58)
        : THREE.MathUtils.clamp(c.steer * c.speed * 0.0055, -0.075, 0.075);
      c.pitch = THREE.MathUtils.lerp(c.pitch, slopePitch, 1 - Math.exp(-8 * dt));
      tel.pitch = THREE.MathUtils.lerp(tel.pitch || 0, targetDynPitch, 1 - Math.exp(-10 * dt));
      c.roll = THREE.MathUtils.lerp(c.roll, targetDynRoll, 1 - Math.exp(-(isBike ? 9.5 : 8) * dt));

      const offRoad = roadMetric.dist > 6.5;
      const bumpAmp = offRoad ? 0.025 : 0.005;
      tel.suspBounce = Math.sin(t * (10 + Math.abs(c.speed) * 0.6)) * bumpAmp * Math.min(1, Math.abs(c.speed) / 6);
      tel.speedMs = c.speed;
      tel.steerAngle = c.steer;
      tel.roll = c.roll;
      tel.braking = (brakeRev > 0 && c.speed > 0.2) || handbrake;
      tel.reversing = c.speed < -0.25;

      // Sync seated avatar inside cabin (head sits cleanly under car roof canopy!)
      w.x = c.x + sideX * 0.42 - fwdX * 0.22;
      w.z = c.z + sideZ * 0.42 - fwdZ * 0.22;
      w.y = c.y;
      w.yaw = c.yaw;
      avatarAnimRef.current.steerAngle = c.steer;

      // Camera Rig across 3 Views + Free 360° Look when stopped!
      const isStopped = Math.abs(c.speed) < 1.1;
      if (!isStopped && !orb.dragging && cameraView === "chase") {
        // Gently realign chase camera after manual peek once car drives forward again
        const timeSinceDrag = (performance.now() - orb.lastDragTime) / 1000;
        if (timeSinceDrag > 0.9) {
          orb.yawOffset = THREE.MathUtils.lerp(orb.yawOffset, 0, 1 - Math.exp(-2.8 * dt));
          orb.pitchOffset = THREE.MathUtils.lerp(orb.pitchOffset, 0.19, 1 - Math.exp(-2.8 * dt));
        }
      }

      if (cameraView === "cockpit") {
        const lookYaw = THREE.MathUtils.clamp(orb.yawOffset, -1.85, 1.85);
        const lookPitch = THREE.MathUtils.clamp(orb.pitchOffset - 0.16, -0.35, 0.55);
        const viewYaw = c.yaw + lookYaw;
        const eyeSide = isBike ? 0 : sideX * 0.42;
        const eyeSideZ = isBike ? 0 : sideZ * 0.42;
        camera.position.set(
          c.x + eyeSide - fwdX * (isBike ? 0.05 : 0.16),
          c.y + (isBike ? 1.38 : 1.09) + tel.suspBounce,
          c.z + eyeSideZ - fwdZ * (isBike ? 0.05 : 0.16)
        );
        camera.lookAt(
          camera.position.x + Math.sin(viewYaw) * Math.cos(lookPitch) * 14,
          camera.position.y + Math.sin(lookPitch) * 14,
          camera.position.z + Math.cos(viewYaw) * Math.cos(lookPitch) * 14
        );
      } else if (cameraView === "cinematic") {
        const cineAng = c.yaw + Math.PI * 0.72 + orb.yawOffset;
        const dist = orb.distance + 1.6;
        const targetPos = new THREE.Vector3(
          c.x - Math.sin(cineAng) * dist,
          c.y + 2.2 + orb.pitchOffset * 3.5,
          c.z - Math.cos(cineAng) * dist
        );
        camera.position.lerp(targetPos, 1 - Math.exp(-5.5 * dt));
        camLookAtSmooth.current.lerp(new THREE.Vector3(c.x, c.y + 0.95, c.z), 1 - Math.exp(-7 * dt));
        camera.lookAt(camLookAtSmooth.current);
      } else {
        // Default 3rd-Person Chase + Dynamic Speed Pullback + Free 360° Orbit when stopped!
        const camYaw = c.yaw + orb.yawOffset;
        const camPitch = THREE.MathUtils.clamp(orb.pitchOffset, -0.05, 1.05);
        const dynDist = orb.distance + (Math.abs(c.speed) / 38) * 1.4;
        const horiz = Math.cos(camPitch) * dynDist;
        const vert = Math.sin(camPitch) * dynDist + 1.35;
        const desiredCam = new THREE.Vector3(
          c.x - Math.sin(camYaw) * horiz,
          Math.max(c.y + 0.65, c.y + vert),
          c.z - Math.cos(camYaw) * horiz
        );
        camera.position.lerp(desiredCam, 1 - Math.exp(-(isStopped ? 10 : 7.5) * dt));
        const lookLead = isStopped ? 0.6 : 3.2;
        const targetLook = new THREE.Vector3(
          c.x + fwdX * lookLead,
          c.y + 1.05,
          c.z + fwdZ * lookLead
        );
        camLookAtSmooth.current.lerp(targetLook, 1 - Math.exp(-9 * dt));
        camera.lookAt(camLookAtSmooth.current);
      }

      focusPosRef.current.set(c.x, c.y, c.z);

      const kmh = Math.abs(c.speed) * 3.6;
      const driftInt =
        (handbrake && kmh > 10 ? 0.85 : 0) +
        (Math.abs(c.steer) > 0.34 && kmh > 35 ? (kmh / 120) * 0.55 : 0);
      audioEngine?.updateTelemetry({
        activeCar: true,
        absSpeedKmh: kmh,
        throttle,
        driftIntensity: driftInt,
        vehicleType: vehicleTypeRef.current,
      });

      checkSkillProximity(c.x, c.z, t, nearbySkillRef, onActiveSkillChange);
    } else if (experiencePhase === "on_foot") {
      // On-Foot 360° Free Exploration Mode
      tel.speedMs = 0;
      tel.doorOpen = 0;
      tel.braking = false;
      tel.occupied = false;

      const moveFwd = modalOpen ? 0 : (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0);
      const moveSide = modalOpen ? 0 : (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      const camYaw = orb.yawOffset;

      if (moveFwd !== 0 || moveSide !== 0) {
        const heading = camYaw + Math.atan2(moveSide, moveFwd);
        const speed = 7.4;
        const nextX = w.x + Math.sin(heading) * speed * dt;
        const nextZ = w.z + Math.cos(heading) * speed * dt;
        const res = resolveWorldCollisions(nextX, nextZ, 0.8, garageUnlocked);
        w.x = res.x;
        w.z = res.z;
        w.yaw = heading;
        w.speed = speed;
      } else {
        w.speed = 0;
      }
      w.y = sampleOpenWorldTerrainY(w.x, w.z);
      avatarAnimRef.current = { visible: true, sitAmount: 0, bikeAmount: 0, walkSpeed: w.speed, steerAngle: 0 };
      bikeRiderAnimRef.current.visible = false;

      const { nearbyDest } = evaluateDestinationProximity(w.x, w.z, lastArrivalCooldownRef.current);
      if (nearbyDest) {
        onCollectKey?.(nearbyDest.id);
      }
      if (nearbyDest?.id !== nearbyDestRef.current?.id) {
        nearbyDestRef.current = nearbyDest;
        onDestinationNearby?.(nearbyDest);
      }

      const camPitch = THREE.MathUtils.clamp(orb.pitchOffset, -0.1, 1.05);
      const dist = THREE.MathUtils.clamp(orb.distance * 0.65, 3.2, 11);
      const desiredCam = new THREE.Vector3(
        w.x - Math.sin(camYaw) * Math.cos(camPitch) * dist,
        Math.max(w.y + 0.7, w.y + Math.sin(camPitch) * dist + 1.35),
        w.z - Math.cos(camYaw) * Math.cos(camPitch) * dist
      );
      camera.position.lerp(desiredCam, 1 - Math.exp(-9 * dt));
      camLookAtSmooth.current.lerp(new THREE.Vector3(w.x, w.y + 1.25, w.z), 1 - Math.exp(-10 * dt));
      camera.lookAt(camLookAtSmooth.current);

      focusPosRef.current.set(w.x, w.y, w.z);
      audioEngine?.updateTelemetry({ activeCar: false, absSpeedKmh: 0, throttle: 0, driftIntensity: 0 });

      checkSkillProximity(w.x, w.z, t, nearbySkillRef, onActiveSkillChange);
    }

    // 3. Apply transforms to active Car / Superbike & Avatar scene nodes
    const isBikeNow = vehicleTypeRef.current === "bike";
    if (carRef.current) {
      carRef.current.visible = !isBikeNow;
      carRef.current.position.set(c.x, c.y, c.z);
      carRef.current.rotation.set(c.pitch, c.yaw, 0, "YXZ");
    }
    if (bikeRef.current) {
      bikeRef.current.visible = isBikeNow;
      bikeRef.current.position.set(c.x, c.y, c.z);
      bikeRef.current.rotation.set(c.pitch, c.yaw, 0, "YXZ");
    }
    if (avatarRef.current) {
      avatarRef.current.position.set(w.x, w.y, w.z);
      avatarRef.current.rotation.set(0, w.yaw, 0);
    }

    // 4. Throttled HUD telemetry snapshot (~12 Hz max so React UI stays ultra-smooth)
    const nowMs = performance.now();
    if (nowMs - lastHudEmitRef.current > 110) {
      lastHudEmitRef.current = nowMs;
      const kmh = Math.round(Math.abs(c.speed) * 3.6);
      const gearStep = isBikeNow ? 31 : 22;
      const gear = c.speed < -0.3 ? "R" : kmh < 2 ? "N" : String(Math.min(6, 1 + Math.floor(kmh / gearStep)));
      const nearCarDist = Math.hypot(w.x - c.x, w.z - c.z);
      onHudTick?.({
        x: experiencePhase === "on_foot" ? w.x : c.x,
        z: experiencePhase === "on_foot" ? w.z : c.z,
        yaw: experiencePhase === "on_foot" ? w.yaw : c.yaw,
        kmh,
        gear,
        isStopped: kmh < 4,
        nearCar: nearCarDist < 7.0,
        activeSeason: seasonStateRef.current.activeKey,
      });
    }
  });

  const envIsOvercast = seasonMode === "rain" || seasonMode === "winter";

  return (
    <>
      <Environment key={envIsOvercast ? "overcast" : "sunny"} resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={envIsOvercast ? 1.5 : 2.5}
          color={envIsOvercast ? "#c8d6e6" : "#fff7ed"}
          position={[18, 28, -16]}
          scale={[42, 16, 1]}
        />
        <Lightformer
          form="rect"
          intensity={envIsOvercast ? 1.35 : 2.1}
          color={envIsOvercast ? "#9bb2cc" : "#c5e3f8"}
          position={[-28, 18, 22]}
          scale={[36, 12, 1]}
        />
        <Lightformer
          form="rect"
          intensity={envIsOvercast ? 0.7 : 1.4}
          color={envIsOvercast ? "#b8c4d4" : "#fde6be"}
          position={[0, 6, -34]}
          scale={[54, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={envIsOvercast ? 0.9 : 1.1}
          color={envIsOvercast ? "#cbd5e1" : "#dbeafe"}
          position={[30, 12, 16]}
          scale={[32, 10, 1]}
        />
        <Lightformer
          form="ring"
          intensity={envIsOvercast ? 0.85 : 1.4}
          color={envIsOvercast ? "#e2e8f0" : "#fef3c7"}
          position={[0, 34, 0]}
          scale={[22, 22, 1]}
        />
        <Lightformer
          form="rect"
          intensity={envIsOvercast ? 0.55 : 0.85}
          color={envIsOvercast ? "#64748b" : "#8e97a3"}
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[48, 48, 1]}
        />
      </Environment>

      <DynamicSunLighting
        focusPosRef={focusPosRef}
        seasonStateRef={seasonStateRef}
        graphicsQuality={graphicsQuality}
        csmRef={csmRef}
      />

      <VehicleReflectionProbe
        carRef={carRef}
        bikeRef={bikeRef}
        avatarRef={avatarRef}
        carPhysRef={carPhys}
        vehicleTypeRef={vehicleTypeRef}
        envMapRef={envMapRef}
        graphicsQuality={graphicsQuality}
      />

      <OpenWorldTerrain seasonStateRef={seasonStateRef} graphicsQuality={graphicsQuality} />
      {/* Monumental Stratified Alpine Waterfall plunging into Central Valley Lake (facing arrival boulevard!) */}
      <Waterfall3D
        position={[-10, -0.82, 37.5]}
        rotation={[0, Math.PI, 0]}
        scale={2.05}
        seasonal
        mistCount={32}
      />
      <VolumetricSunShafts seasonStateRef={seasonStateRef} />
      <WeatherEffects3D
        seasonStateRef={seasonStateRef}
        focusPosRef={focusPosRef}
        carPhysRef={carPhys}
        vehicleTypeRef={vehicleTypeRef}
        graphicsQuality={graphicsQuality}
        disableWake
      />
      <VolumetricTireSmoke3D
        carPhysRef={carPhys}
        telemetryRef={telemetryRef}
        vehicleTypeRef={vehicleTypeRef}
        seasonStateRef={seasonStateRef}
        graphicsQuality={graphicsQuality}
      />
      <InstancedWorldProps
        timeOfDayRef={timeOfDayRef}
        seasonStateRef={seasonStateRef}
        graphicsQuality={graphicsQuality}
      />
      <WorldLivingLife3D seasonStateRef={seasonStateRef} />
      <DestinationDistricts
        activeDestId={activeDestId}
        activeSkill={activeSkill}
        onHoverSkill={onActiveSkillChange}
        onInspectDestination={(destId) => {
          const found = WORLD_DESTINATIONS.find((d) => d.id === destId);
          if (found) onDestinationArrive?.(found, true);
        }}
        onSelectProjectBuilding={(projIdx) => {
          const projDest = WORLD_DESTINATIONS.find((d) => d.id === "projects");
          if (projDest) onDestinationArrive?.(projDest, true, projIdx);
        }}
      />
      <HomeGarage3D
        collectedKeys={collectedKeys}
        garageOpenProgressRef={garageOpenProgressRef}
      />
      <SportsCar3D
        carRef={carRef}
        telemetryRef={telemetryRef}
        timeOfDayRef={timeOfDayRef}
        envMapRef={envMapRef}
      />
      <Superbike3D
        bikeRef={bikeRef}
        telemetryRef={telemetryRef}
        timeOfDayRef={timeOfDayRef}
        envMapRef={envMapRef}
      >
        <group position={[0, 0.08, -0.26]}>
          <DriverAvatar3D avatarRef={bikeRiderRef} animStateRef={bikeRiderAnimRef} />
        </group>
      </Superbike3D>
      <DriverAvatar3D avatarRef={avatarRef} animStateRef={avatarAnimRef} />
      {graphicsQuality !== "low" && (
        <PostFXPipeline
          csmRef={csmRef}
          carPhysRef={carPhys}
          vehicleTypeRef={vehicleTypeRef}
          seasonStateRef={seasonStateRef}
          graphicsQuality={graphicsQuality}
        />
      )}
    </>
  );
}

function evaluateDestinationProximity(x, z, cooldownMap) {
  let nearbyDest = null;
  let activeDest = null;
  const now = performance.now();

  for (let i = 0; i < WORLD_DESTINATIONS.length; i++) {
    const d = WORLD_DESTINATIONS[i];
    const distStop = Math.hypot(x - d.stopPos[0], z - d.stopPos[2]);
    const distBldg = Math.hypot(x - d.buildingPos[0], z - d.buildingPos[2]);
    const minDist = Math.min(distStop, distBldg);
    if (minDist < d.triggerRadius) {
      nearbyDest = d;
      const last = cooldownMap[d.id] || 0;
      if (now - last > 18000 && distStop < 11.5) {
        activeDest = d;
      }
      break;
    }
  }
  return { nearbyDest, activeDest };
}

function checkSkillProximity(x, z, timeSec, nearbySkillRef, onActiveSkillChange) {
  const skillsDest = WORLD_DESTINATIONS[3]; // Destination 4: Technical Skills Lab
  const bPos = skillsDest.buildingPos;
  if (Math.hypot(x - bPos[0], z - bPos[2]) > 34) {
    if (nearbySkillRef.current) {
      nearbySkillRef.current = null;
      onActiveSkillChange?.(null);
    }
    return;
  }

  let closest = null;
  let minD = 9.5;
  const yaw = skillsDest.buildingYaw;
  for (let i = 0; i < WORLD_SKILLS.length; i++) {
    const ang = (i / WORLD_SKILLS.length) * Math.PI * 2 + timeSec * 0.14;
    const rad = i % 2 === 0 ? 10.6 : 12.6;
    const lx = Math.cos(ang) * rad;
    const lz = Math.sin(ang) * rad;
    const wx = bPos[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw);
    const wz = bPos[2] - lx * Math.sin(yaw) + lz * Math.cos(yaw);
    const d = Math.hypot(x - wx, z - wz);
    if (d < minD) {
      minD = d;
      closest = WORLD_SKILLS[i];
    }
  }
  if (closest?.name !== nearbySkillRef.current?.name) {
    nearbySkillRef.current = closest;
    onActiveSkillChange?.(closest);
  }
}

export const DrivingWorldScene = memo(function DrivingWorldScene({
  experiencePhase,
  cameraView,
  paused,
  modalOpen,
  graphicsQuality,
  seasonMode,
  vehicleType = "car",
  activeDestId,
  activeSkill,
  autoTourActive,
  autoTourTargetIdx,
  gameComplete,
  collectedKeys,
  garageUnlocked,
  keysRef,
  audioEngine,
  actionRef,
  onBoardingComplete,
  onReboardComplete,
  onExitComplete,
  onDestinationNearby,
  onDestinationArrive,
  onAutoTourArrived,
  onCollectKey,
  onNearHomeGarage,
  onParkedAtGarage,
  onActiveSkillChange,
  onHudTick,
  onReady,
}) {
  const dragOrbitRef = useRef({
    yawOffset: 0,
    pitchOffset: 0.18,
    distance: 7.4,
    dragging: false,
    lastX: 0,
    lastY: 0,
    lastDragTime: 0,
  });

  // Clean drag-to-orbit strictly bound to the canvas wrapper (never blocks HUD buttons/modals)
  useEffect(() => {
    const onPointerMove = (e) => {
      const o = dragOrbitRef.current;
      if (!o.dragging) return;
      const dx = e.clientX - o.lastX;
      const dy = e.clientY - o.lastY;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
      o.yawOffset -= dx * 0.0065;
      o.pitchOffset = THREE.MathUtils.clamp(o.pitchOffset + dy * 0.0055, -0.15, 1.15);
      o.lastDragTime = performance.now();
    };

    const onPointerUp = () => {
      dragOrbitRef.current.dragging = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  const dprSetting =
    graphicsQuality === "low"
      ? [1, 1]
      : graphicsQuality === "medium"
        ? [1, 1.35]
        : graphicsQuality === "high"
          ? [1, 1.7]
          : [1, 2];

  return (
    <SceneErrorBoundary
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-slate-950 p-6 text-center text-white">
          <div className="max-w-md space-y-3 rounded-2xl border border-sky-500/30 bg-slate-900/90 p-6">
            <h2 className="font-display text-xl font-bold text-sky-300">
              WebGL 3D Fallback Activated
            </h2>
            <p className="text-sm text-slate-300">
              Your browser paused WebGL rendering. Use the Chapter Navigation bar or HUD buttons to explore all 7 portfolio destinations directly.
            </p>
          </div>
        </div>
      }
    >
      <div
        className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={(e) => {
          audioEngine?.resume();
          const o = dragOrbitRef.current;
          o.dragging = true;
          o.lastX = e.clientX;
          o.lastY = e.clientY;
          o.lastDragTime = performance.now();
        }}
        onWheel={(e) => {
          const o = dragOrbitRef.current;
          o.distance = THREE.MathUtils.clamp(o.distance + e.deltaY * 0.008, 4.4, 16.5);
        }}
      >
        <Canvas
          shadows={graphicsQuality !== "low"}
          dpr={dprSetting}
          camera={{ position: [-6, 3.2, -133], fov: 56, near: 0.15, far: 1200 }}
          gl={{
            antialias: graphicsQuality !== "low",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
            powerPreference: "high-performance",
          }}
        >
          <Suspense fallback={null}>
            <SimulationController
              experiencePhase={experiencePhase}
              cameraView={cameraView}
              paused={paused}
              modalOpen={modalOpen}
              graphicsQuality={graphicsQuality}
              seasonMode={seasonMode}
              vehicleType={vehicleType}
              activeDestId={activeDestId}
              activeSkill={activeSkill}
              autoTourActive={autoTourActive}
              autoTourTargetIdx={autoTourTargetIdx}
              gameComplete={gameComplete}
              collectedKeys={collectedKeys}
              garageUnlocked={garageUnlocked}
              keysRef={keysRef}
              dragOrbitRef={dragOrbitRef}
              audioEngine={audioEngine}
              actionRef={actionRef}
              onBoardingComplete={onBoardingComplete}
              onReboardComplete={onReboardComplete}
              onExitComplete={onExitComplete}
              onDestinationNearby={onDestinationNearby}
              onDestinationArrive={onDestinationArrive}
              onAutoTourArrived={onAutoTourArrived}
              onCollectKey={onCollectKey}
              onNearHomeGarage={onNearHomeGarage}
              onParkedAtGarage={onParkedAtGarage}
              onActiveSkillChange={onActiveSkillChange}
              onHudTick={onHudTick}
              onReady={onReady}
            />
          </Suspense>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
});
