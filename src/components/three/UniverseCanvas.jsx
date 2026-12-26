import { Suspense, Component, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { DualWorldEnvironment } from "./DualWorldEnvironment";
import { Character3D } from "./Character3D";
import { WorldLandmarks } from "./WorldLandmarks";
import { NAV_SECTIONS, SCENE_ART } from "../../constants/portfolioData";
import { getNearestSectionIndex, shapeSectionProgress } from "../../constants/scrollChapters";

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CameraRig({ scrollProgressRef, pointerRef, reducedMotion }) {
  const smoothProgressRef = useRef(0);
  const camCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 2.25, 8.8),     // 0: Hero
        new THREE.Vector3(1.6, 2.4, -17.0),    // 1: About (Mini-world left)
        new THREE.Vector3(-1.4, 2.5, -43.0),   // 2: Education (Mini-world right)
        new THREE.Vector3(1.4, 2.55, -69.0),   // 3: Experience (Mini-world left)
        new THREE.Vector3(-1.6, 2.6, -95.0),   // 4: Skills (Mini-world right)
        new THREE.Vector3(0.0, 2.8, -124.2),   // 5: Projects Center Stage
        new THREE.Vector3(-1.4, 2.45, -151.0), // 6: Certifications (Mini-world right)
        new THREE.Vector3(1.4, 2.55, -176.5),  // 7: Contact (Mini-world left)
        new THREE.Vector3(0.0, 2.34, -201.2),  // 8: Finale Close-Up Thank You (full frame below navbar)
      ]),
    []
  );

  const lookCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 1.9, 0.0),
        new THREE.Vector3(-1.2, 2.0, -26.0),
        new THREE.Vector3(1.2, 2.1, -52.0),
        new THREE.Vector3(-1.2, 2.15, -78.0),
        new THREE.Vector3(1.4, 2.3, -104.0),
        new THREE.Vector3(0.0, 2.25, -135.8),
        new THREE.Vector3(1.2, 2.1, -160.0),
        new THREE.Vector3(-1.2, 2.3, -186.0),
        new THREE.Vector3(0.0, 2.52, -210.6),   // Frame full body cleanly inside viewport
      ]),
    []
  );

  const camPos = useMemo(() => new THREE.Vector3(), []);
  const lookPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = shapeSectionProgress(scrollProgressRef?.current || 0);
    const damp = reducedMotion ? 1 : 1 - Math.exp(-8.5 * dt);
    smoothProgressRef.current = THREE.MathUtils.lerp(smoothProgressRef.current, target, damp);

    camCurve.getPointAt(smoothProgressRef.current, camPos);
    lookCurve.getPointAt(smoothProgressRef.current, lookPos);

    const aspect = state.size.width / Math.max(state.size.height, 1);
    const isPortraitMobile = aspect < 0.75;
    const sp = smoothProgressRef.current;
    const heroWeight = isPortraitMobile ? Math.max(0, 1 - sp / 0.12) : 0;
    const finaleWeight = isPortraitMobile ? Math.max(0, (sp - 0.88) / 0.12) : 0;

    const extraZ = isPortraitMobile
      ? 4.6 + heroWeight * 1.0 + finaleWeight * 0.7
      : aspect < 1.15
        ? 2.2
        : 0;
    const mobileLiftY = isPortraitMobile ? 0.35 : extraZ * 0.12;
    const lookRaiseY = heroWeight * 1.15 + finaleWeight * 0.75;

    const px = reducedMotion ? 0 : (pointerRef?.current?.x || 0) * 0.42;
    const py = reducedMotion ? 0 : (pointerRef?.current?.y || 0) * 0.2;

    state.camera.position.set(camPos.x + px, camPos.y + py + mobileLiftY, camPos.z + extraZ);
    state.camera.lookAt(lookPos.x + px * 0.3, lookPos.y + py * 0.2 + lookRaiseY, lookPos.z);
  });

  return null;
}

function resolveZoneFromProgress(sp) {
  const idx = getNearestSectionIndex(sp, NAV_SECTIONS.length);
  return NAV_SECTIONS[idx]?.id || "home";
}

/**
 * Unified 3D interaction handler across every section Mini-World:
 * - Drag on any empty 3D stage to manually rotate that section's 3D Mini-World turntable 360°.
 * - Inside Projects (0.64..0.79), tilt & click/tap any 3D project screen to inspect details on the right.
 */
function ProjectRaycastHandler({
  scrollProgressRef,
  projectControlRef,
  worldControlRef,
  onHoverProject,
  onOpenProject,
}) {
  const { camera, scene } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: 0,
    pointerType: "mouse",
  });

  useEffect(() => {
    const isInteractiveTarget = (target) =>
      Boolean(target?.closest?.("button, a, header, input, textarea, label, [data-project-panel]"));

    const resolveProjectHit = (clientX, clientY) => {
      const sp = scrollProgressRef?.current || 0;
      if (resolveZoneFromProgress(sp) !== "projects") return null;

      const root = scene.getObjectByName("project-exhibition-root");
      if (!root) return null;

      ndcRef.current.x = (clientX / window.innerWidth) * 2 - 1;
      ndcRef.current.y = -(clientY / window.innerHeight) * 2 + 1;

      raycasterRef.current.setFromCamera(ndcRef.current, camera);
      const hits = raycasterRef.current.intersectObject(root, true);
      for (let i = 0; i < hits.length; i++) {
        let obj = hits[i].object;
        while (obj) {
          if (typeof obj.userData?.projectIdx === "number") {
            return obj.userData.projectIdx;
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const onPointerDown = (e) => {
      const sp = scrollProgressRef?.current || 0;
      const zone = resolveZoneFromProgress(sp);
      if (zone === "home" || zone === "thankyou") return;
      if (isInteractiveTarget(e.target)) return;

      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: 0,
        pointerType: e.pointerType || "mouse",
      };
    };

    const onPointerMove = (e) => {
      const ds = dragStateRef.current;
      const zone = resolveZoneFromProgress(scrollProgressRef?.current || 0);

      if (ds.active) {
        const dx = e.clientX - ds.lastX;
        const dy = e.clientY - ds.lastY;
        ds.lastX = e.clientX;
        ds.lastY = e.clientY;
        ds.moved += Math.hypot(dx, dy);

        const allowTouchDrag =
          ds.pointerType !== "touch" ||
          Math.abs(e.clientX - ds.startX) > Math.abs(e.clientY - ds.startY);

        if (allowTouchDrag) {
          if (zone === "projects" && projectControlRef?.current) {
            projectControlRef.current.targetYaw += dx * 0.0085;
            if (ds.pointerType !== "touch") {
              projectControlRef.current.targetPitch = THREE.MathUtils.clamp(
                projectControlRef.current.targetPitch + dy * 0.004,
                -0.18,
                0.36
              );
            }
          } else if (zone !== "home" && zone !== "thankyou" && worldControlRef?.current) {
            worldControlRef.current[zone] = (worldControlRef.current[zone] || 0) + dx * 0.009;
          }
          document.body.style.cursor = "grabbing";
        }
        return;
      }

      if (zone === "home" || zone === "thankyou" || isInteractiveTarget(e.target)) {
        document.body.style.cursor = "";
        onHoverProject?.(null);
        return;
      }

      const idx = resolveProjectHit(e.clientX, e.clientY);
      document.body.style.cursor = idx !== null ? "pointer" : "grab";
      onHoverProject?.(idx);
    };

    const finishPointer = (e) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      const wasTap = ds.moved < 6;
      ds.active = false;

      if (wasTap && !isInteractiveTarget(e.target)) {
        const idx = resolveProjectHit(e.clientX, e.clientY);
        if (idx !== null) {
          onOpenProject?.(idx);
        }
      }

      const zone = resolveZoneFromProgress(scrollProgressRef?.current || 0);
      if (zone !== "home" && zone !== "thankyou" && !isInteractiveTarget(e.target)) {
        const hoverIdx = resolveProjectHit(e.clientX, e.clientY);
        document.body.style.cursor = hoverIdx !== null ? "pointer" : "grab";
      } else {
        document.body.style.cursor = "";
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", finishPointer);
    window.addEventListener("pointercancel", finishPointer);
    return () => {
      document.body.style.cursor = "";
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishPointer);
      window.removeEventListener("pointercancel", finishPointer);
    };
  }, [
    camera,
    scene,
    scrollProgressRef,
    projectControlRef,
    worldControlRef,
    onHoverProject,
    onOpenProject,
  ]);

  return null;
}

export function UniverseCanvas({
  isDayMode,
  scrollProgressRef,
  pointerRef,
  activeProjectIdx,
  hoveredProjectIdx,
  onHoverProject,
  onOpenProject,
  projectControlRef,
  worldControlRef,
  projectModalOpen,
  hoveredSkillColor,
  activeExpIdx,
  hoveredCertIdx,
  reducedMotion,
}) {
  const themeBlendRef = useRef(isDayMode ? 1 : 0);
  const fallbackBg = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        backgroundImage: `url(${
          isDayMode ? SCENE_ART.daySunriseMountains : SCENE_ART.nightNebulaPlanet
        })`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    />
  );

  return (
    <WebGLErrorBoundary fallback={fallbackBg}>
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
        }}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 48, near: 0.1, far: 1200, position: [0, 2.25, 8.8] }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <Environment key={isDayMode ? "day-env" : "night-env"} resolution={256} frames={1}>
            <Lightformer
              form="rect"
              intensity={isDayMode ? 2.1 : 0.22}
              color={isDayMode ? "#e0f2fe" : "#38bdf8"}
              position={[0, 14, 10]}
              scale={[28, 12, 1]}
            />
            <Lightformer
              form="rect"
              intensity={isDayMode ? 1.65 : 0.28}
              color={isDayMode ? "#fff7ed" : "#6366f1"}
              position={[16, 8, -12]}
              scale={[24, 10, 1]}
            />
            <Lightformer
              form="ring"
              intensity={isDayMode ? 1.2 : 0.18}
              color={isDayMode ? "#fef3c7" : "#1e3a8a"}
              position={[-12, 6, -10]}
              scale={14}
            />
            <Lightformer
              form="rect"
              intensity={isDayMode ? 0.85 : 0.06}
              color={isDayMode ? "#8e97a3" : "#0b1120"}
              position={[0, -6, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[38, 38, 1]}
            />
          </Environment>

          <Suspense fallback={null}>
            <DualWorldEnvironment
              isDayMode={isDayMode}
              themeBlendRef={themeBlendRef}
              scrollProgressRef={scrollProgressRef}
            />
            <Character3D
              scrollProgressRef={scrollProgressRef}
              themeBlendRef={themeBlendRef}
              reducedMotion={reducedMotion}
            />
            <WorldLandmarks
              themeBlendRef={themeBlendRef}
              activeProjectIdx={activeProjectIdx}
              hoveredProjectIdx={hoveredProjectIdx}
              projectInspectOpen={projectModalOpen}
              projectControlRef={projectControlRef}
              worldControlRef={worldControlRef}
              hoveredSkillColor={hoveredSkillColor}
              activeExpIdx={activeExpIdx}
              hoveredCertIdx={hoveredCertIdx}
            />
          </Suspense>

          <CameraRig
            scrollProgressRef={scrollProgressRef}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />
          <ProjectRaycastHandler
            scrollProgressRef={scrollProgressRef}
            projectControlRef={projectControlRef}
            worldControlRef={worldControlRef}
            onHoverProject={onHoverProject}
            onOpenProject={onOpenProject}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
