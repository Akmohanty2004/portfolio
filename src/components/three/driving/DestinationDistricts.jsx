import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../../constants/portfolioData";
import { WORLD_DESTINATIONS, WORLD_SKILLS, getDestinationBannerPose } from "../../../constants/drivingWorldData";
import { GltfModelSlot } from "./GltfModelSlot";
import { createFoliageCanopyTexture } from "../realisticAssets";
import {
  createBannerSignTexture,
  createBrickPbrMaps,
  createDetailedInfoBoardTexture,
  createFacadeGlassTexture,
  createSkillPlateTexture,
  createStuccoPbrMaps,
  createWaterNormalMap,
  createWoodPbrMaps,
} from "./drivingTextures";
import { applySeasonalShader } from "./seasonalMaterial";

function ParkBench({ position = [0, 0, 0], rotation = [0, 0, 0], woodMat }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.44, 0]} material={woodMat} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.08, 0.56]} />
      </mesh>
      <mesh position={[0, 0.78, -0.24]} rotation={[-0.18, 0, 0]} material={woodMat} castShadow>
        <boxGeometry args={[1.9, 0.42, 0.07]} />
      </mesh>
      {[-0.78, 0.78].map((lx) => (
        <mesh key={lx} position={[lx, 0.22, 0]} castShadow>
          <boxGeometry args={[0.1, 0.44, 0.5]} />
          <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Museum-grade anodized architectural information monolith (zero cheesy neon border slabs).
 */
function WorldInfoBoard({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 7.4,
  height = 4.6,
  badge,
  title,
  subtitle,
  lines,
  tags,
  accent,
  highlightRight,
  showPylons = true,
  slateMat,
  onClick,
}) {
  const tex = useMemo(
    () =>
      createDetailedInfoBoardTexture({
        badge,
        title,
        subtitle,
        lines,
        tags,
        accent,
        highlightRight,
      }),
    [badge, title, subtitle, lines, tags, accent, highlightRight]
  );

  useEffect(() => () => tex.dispose(), [tex]);

  const panelY = showPylons ? height * 0.5 + 1.0 : 0;

  return (
    <group position={position} rotation={rotation}>
      {showPylons && (
        <>
          {[-width * 0.36, width * 0.36].map((px) => (
            <group key={px} position={[px, 0, 0]}>
              <mesh position={[0, 0.22, 0]} material={slateMat} castShadow receiveShadow>
                <boxGeometry args={[0.64, 0.44, 0.64]} />
              </mesh>
              <mesh position={[0, panelY * 0.5, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.145, panelY, 12]} />
                <meshStandardMaterial color="#1f2937" metalness={0.85} roughness={0.24} />
              </mesh>
            </group>
          ))}
        </>
      )}
      <group position={[0, panelY, 0]}>
        <mesh castShadow>
          <boxGeometry args={[width + 0.26, height + 0.26, 0.24]} />
          <meshStandardMaterial color="#111827" metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Top snow-catching architectural hood cap */}
        <mesh position={[0, height * 0.5 + 0.17, 0.03]} material={slateMat} castShadow>
          <boxGeometry args={[width + 0.4, 0.1, 0.42]} />
        </mesh>
        <mesh
          position={[0, 0, 0.13]}
          onClick={(e) => {
            if (onClick) {
              e.stopPropagation();
              onClick();
            }
          }}
        >
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} />
        </mesh>
        <mesh position={[0, 0, -0.13]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} />
        </mesh>
      </group>
    </group>
  );
}

function DestinationPlazaBeacon({ dest, activeDestId, slateMat, onInspectDestination }) {
  const ringRef = useRef(null);
  const bannerPose = useMemo(() => getDestinationBannerPose(dest), [dest]);

  const signTex = useMemo(
    () => createBannerSignTexture(dest.chapterTitle, dest.buildingName, dest.accent),
    [dest.chapterTitle, dest.buildingName, dest.accent]
  );

  useEffect(() => () => signTex.dispose(), [signTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const isNear = activeDestId === dest.id;
    if (ringRef.current) {
      const s = isNear ? 1.07 + Math.sin(t * 4) * 0.04 : 1 + Math.sin(t * 2) * 0.02;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      <group position={dest.stopPos}>
        <mesh
          ref={ringRef}
          position={[0, 0.066, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onInspectDestination?.(dest.id);
          }}
        >
          <ringGeometry args={[3.4, 4.05, 52]} />
          <meshBasicMaterial color={dest.accent} transparent opacity={0.82} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.058, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.35, 42]} />
          <meshBasicMaterial color={dest.accent} transparent opacity={0.1} />
        </mesh>
      </group>

      <group position={[bannerPose.x, 0, bannerPose.z]} rotation={[0, bannerPose.yaw, 0]}>
        {[-2.2, 2.2].map((bx) => (
          <group key={bx} position={[bx, 0, 0]}>
            <mesh position={[0, 0.2, 0]} material={slateMat} castShadow receiveShadow>
              <boxGeometry args={[0.56, 0.4, 0.56]} />
            </mesh>
            <mesh position={[0, 2.1, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.14, 4.2, 12]} />
              <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 4.55, 0]} material={slateMat} castShadow>
          <boxGeometry args={[5.42, 0.18, 0.36]} />
        </mesh>
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[5.2, 1.75, 0.24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0, 3.65, 0.13]} onClick={() => onInspectDestination?.(dest.id)}>
          <planeGeometry args={[4.95, 1.55]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
        <mesh
          position={[0, 3.65, -0.13]}
          rotation={[0, Math.PI, 0]}
          onClick={() => onInspectDestination?.(dest.id)}
        >
          <planeGeometry args={[4.95, 1.55]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Dest 1: Modern Cantilevered Residence, Infinity Pool, Pergola Loungers & Framed Portrait
 */
function AboutVillaBuilding({ mats, waterNormal, dest, onInspect }) {
  const portraitTex = useMemo(() => {
    const t = new THREE.TextureLoader().load(PROFILE.photo);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useEffect(() => () => portraitTex.dispose(), [portraitTex]);

  return (
    <group>
      <mesh position={[0, 0.45, 0]} material={mats.slateMat} receiveShadow castShadow>
        <boxGeometry args={[18, 0.9, 13]} />
      </mesh>
      <mesh position={[0, 0.25, 6.75]} material={mats.stuccoMat} receiveShadow>
        <boxGeometry args={[7.8, 0.5, 0.7]} />
      </mesh>

      {/* Main Ground Villa Floor + Cedar Timber Feature Wall */}
      <mesh position={[-2, 3.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[12, 4.4, 10]} />
        <meshPhysicalMaterial map={mats.warmGlass} metalness={0.38} roughness={0.12} clearcoat={0.85} />
      </mesh>
      <mesh position={[-6.2, 3.1, 5.04]} material={mats.woodMat} castShadow>
        <boxGeometry args={[3.4, 4.3, 0.12]} />
      </mesh>

      {/* Cantilevered Upper Studio Wing + Cedar Soffits & Glass Balustrades */}
      <mesh position={[1.8, 6.9, 0.6]} material={mats.stuccoMat} castShadow receiveShadow>
        <boxGeometry args={[15, 3.4, 9]} />
      </mesh>
      <mesh position={[5.6, 5.16, 0.6]} material={mats.woodMat}>
        <boxGeometry args={[7.4, 0.16, 8.8]} />
      </mesh>
      <mesh position={[1.8, 6.9, 5.14]}>
        <planeGeometry args={[13.6, 2.7]} />
        <meshPhysicalMaterial
          map={mats.warmGlass}
          roughness={0.08}
          metalness={0.35}
          clearcoat={0.92}
        />
      </mesh>
      {[-3.4, -0.8, 1.8, 4.4, 7.0].map((mx) => (
        <mesh key={mx} position={[mx, 6.9, 5.18]}>
          <boxGeometry args={[0.1, 2.8, 0.1]} />
          <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      {[5.8, -5.8].map((px) => (
        <mesh key={px} position={[px, 2.9, 4.2]} castShadow>
          <cylinderGeometry args={[0.25, 0.28, 4.4, 14]} />
          <meshStandardMaterial color="#27272a" metalness={0.82} roughness={0.24} />
        </mesh>
      ))}

      {/* Coping Stone Infinity Pool + Normal-Mapped Water + Teak Poolside Loungers (clear of water!) */}
      <mesh position={[0, 0.92, 5.3]} material={mats.stuccoMat} receiveShadow>
        <boxGeometry args={[12.2, 0.12, 3.0]} />
      </mesh>
      <mesh position={[0, 1.0, 5.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11.4, 2.3]} />
        <meshPhysicalMaterial
          color="#0284c7"
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.24, 0.24)}
          roughness={0.05}
          metalness={0.32}
          clearcoat={1}
        />
      </mesh>
      {[-3.8, -2.5].map((lx) => (
        <group key={lx} position={[lx, 0.9, 2.55]}>
          <mesh position={[0, 0.18, 0]} material={mats.woodMat} castShadow>
            <boxGeometry args={[0.72, 0.1, 1.45]} />
          </mesh>
          <mesh position={[0, 0.34, -0.52]} rotation={[0.45, 0, 0]} material={mats.woodMat} castShadow>
            <boxGeometry args={[0.72, 0.08, 0.52]} />
          </mesh>
        </group>
      ))}

      {/* Architectural Roof Fascia */}
      <mesh position={[1.8, 8.72, 0.6]} material={mats.slateMat} castShadow>
        <boxGeometry args={[15.3, 0.26, 9.3]} />
      </mesh>
      <mesh position={[1.8, 8.58, 5.25]}>
        <boxGeometry args={[15.1, 0.07, 0.08]} />
        <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.1} />
      </mesh>

      {/* Landscaped Limestone Planters + Multi-Lobe Foliage + Lit Portrait Pedestal */}
      {[-7.4, 7.4].map((hx) => (
        <group key={hx} position={[hx, 0.9, 5.8]}>
          <mesh position={[0, 0.28, 0]} material={mats.stuccoMat} castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.56, 1.3]} />
          </mesh>
          {[-0.65, 0, 0.65].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.72, 0]} material={mats.hedgeMat} castShadow>
              <dodecahedronGeometry args={[0.42, 1]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-5.4, 2.5, 5.15]} castShadow>
        <boxGeometry args={[2.6, 2.9, 0.18]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[-5.4, 3.92, 5.28]}>
        <boxGeometry args={[1.6, 0.08, 0.18]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.35} />
      </mesh>
      <mesh position={[-5.4, 2.5, 5.26]}>
        <planeGeometry args={[2.2, 2.5]} />
        <meshBasicMaterial map={portraitTex} />
      </mesh>

      <WorldInfoBoard
        position={[3.8, 0.9, 8.2]}
        rotation={[0, -0.18, 0]}
        width={9.2}
        height={5.4}
        badge={dest.chapterTitle}
        title={dest.title}
        subtitle={dest.subtitle}
        lines={[dest.summary, ...(dest.highlights || [])]}
        tags={["React.js", "MERN Stack", "AI/ML", "Python", "Odisha, India"]}
        accent={dest.accent}
        slateMat={mats.slateMat}
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 2: GIFT Autonomous University Campus — Fixed Proud Entrance Arch Banner,
 * Moving Clock Hands, Waving Campus Flag, Multi-Tier Fountain & Benches
 */
function UniversityCampusBuilding({ mats, waterNormal, dest, onInspect }) {
  const waterJetRef = useRef(null);
  const flagRef = useRef(null);
  const hourHandRef = useRef(null);
  const minHandRef = useRef(null);

  const gateBannerTex = useMemo(
    () => createBannerSignTexture("ESTD · BHUBANESWAR", "GIFT AUTONOMOUS CAMPUS", "#fbbf24"),
    []
  );

  useEffect(() => () => gateBannerTex.dispose(), [gateBannerTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (waterJetRef.current) {
      waterJetRef.current.scale.y = 0.88 + Math.sin(t * 5.2) * 0.22;
    }
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * 3.1) * 0.16;
    }
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z = -(t * 0.02 + 1.1);
    }
    if (minHandRef.current) {
      minHandRef.current.rotation.z = -(t * 0.24 + 0.4);
    }
  });

  return (
    <group>
      <mesh position={[0, 0.35, 0]} material={mats.stuccoMat} receiveShadow castShadow>
        <boxGeometry args={[28, 0.7, 22]} />
      </mesh>
      <mesh position={[0, 4.8, -3.5]} material={mats.brickMat} castShadow receiveShadow>
        <boxGeometry args={[20.2, 8.2, 8.6]} />
      </mesh>
      <mesh position={[0, 9.05, -3.5]} material={mats.stuccoMat} castShadow>
        <boxGeometry args={[21.2, 0.58, 9.4]} />
      </mesh>
      <mesh position={[0, 4.8, 0.84]}>
        <planeGeometry args={[18, 6.8]} />
        <meshPhysicalMaterial map={mats.coolGlass} roughness={0.12} metalness={0.36} clearcoat={0.8} />
      </mesh>

      {/* Brick Clock Tower + Real Animated Hour/Minute Hands */}
      <mesh position={[0, 12.1, -2.5]} material={mats.brickMat} castShadow>
        <boxGeometry args={[4.4, 6.2, 4.4]} />
      </mesh>
      <mesh position={[0, 15.25, -2.5]} material={mats.stuccoMat} castShadow>
        <boxGeometry args={[4.9, 0.48, 4.9]} />
      </mesh>
      <mesh position={[0, 17.1, -2.5]} rotation={[0, Math.PI / 4, 0]} material={mats.copperMat} castShadow>
        <coneGeometry args={[3.5, 3.6, 4]} />
      </mesh>
      <mesh position={[0, 12.5, -0.26]}>
        <circleGeometry args={[1.25, 28]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[0, 12.5, -0.21]}>
        <ringGeometry args={[1.2, 1.38, 32]} />
        <meshStandardMaterial color="#1e293b" metalness={0.84} roughness={0.2} />
      </mesh>
      <group ref={hourHandRef} position={[0, 12.5, -0.15]}>
        <mesh position={[0, 0.34, 0]}>
          <boxGeometry args={[0.1, 0.68, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
      <group ref={minHandRef} position={[0, 12.5, -0.09]}>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.065, 0.96, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* Fluted Sandstone Colonnade */}
      {[-7.5, -5, -2.5, 2.5, 5, 7.5].map((cx) => (
        <group key={cx} position={[cx, 0.7, 1.8]}>
          <mesh position={[0, 0.25, 0]} material={mats.stuccoMat} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.5, 0.96]} />
          </mesh>
          <mesh position={[0, 3.3, 0]} material={mats.stuccoMat} castShadow>
            <cylinderGeometry args={[0.31, 0.38, 5.8, 16]} />
          </mesh>
          <mesh position={[0, 6.3, 0]} material={mats.stuccoMat} castShadow>
            <boxGeometry args={[0.94, 0.36, 0.94]} />
          </mesh>
        </group>
      ))}

      {/* Grand University Entrance Piers & UNCLIPPED Proud Arch Banner (Fixed!) */}
      {[-5.6, 5.6].map((gx) => (
        <group key={gx} position={[gx, 0.7, 11.4]}>
          <mesh position={[0, 3.1, 0]} material={mats.brickMat} castShadow>
            <boxGeometry args={[1.7, 6.2, 1.7]} />
          </mesh>
          <mesh position={[0, 6.35, 0]} material={mats.stuccoMat} castShadow>
            <boxGeometry args={[2.05, 0.4, 2.05]} />
          </mesh>
        </group>
      ))}
      {/* Cross Lintel Beam cleanly supporting proud elevated signboard */}
      <mesh position={[0, 7.1, 11.4]} material={mats.slateMat} castShadow>
        <boxGeometry args={[13.2, 0.72, 1.28]} />
      </mesh>
      <mesh position={[0, 8.15, 11.55]} castShadow>
        <boxGeometry args={[8.4, 2.35, 0.28]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 9.38, 11.55]} material={mats.stuccoMat} castShadow>
        <boxGeometry args={[8.7, 0.16, 0.44]} />
      </mesh>
      <mesh position={[0, 8.15, 11.71]}>
        <planeGeometry args={[8.0, 2.12]} />
        <meshBasicMaterial map={gateBannerTex} />
      </mesh>
      <mesh position={[0, 8.15, 11.39]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[8.0, 2.12]} />
        <meshBasicMaterial map={gateBannerTex} />
      </mesh>

      {/* Campus Flagpole with Waving Banner */}
      <group position={[-9.5, 0.7, 8.5]}>
        <mesh position={[0, 4.5, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.085, 9.0, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
        </mesh>
        <group ref={flagRef} position={[0, 8.1, 0]}>
          <mesh position={[0.95, 0, 0]}>
            <planeGeometry args={[1.9, 1.05]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.75} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>

      {/* Limestone Courtyard Fountain + Park Benches */}
      <mesh position={[0, 0.9, 6.2]} material={mats.stuccoMat} receiveShadow castShadow>
        <cylinderGeometry args={[2.5, 2.85, 0.58, 32]} />
      </mesh>
      <mesh position={[0, 1.13, 6.2]}>
        <cylinderGeometry args={[2.1, 2.1, 0.08, 32]} />
        <meshPhysicalMaterial
          color="#0284c7"
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.25, 0.25)}
          roughness={0.05}
          metalness={0.32}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 1.5, 6.2]} material={mats.stuccoMat} castShadow>
        <cylinderGeometry args={[0.35, 0.45, 0.65, 16]} />
      </mesh>
      <mesh ref={waterJetRef} position={[0, 2.25, 6.2]}>
        <coneGeometry args={[0.56, 1.75, 16]} />
        <meshPhysicalMaterial color="#dbeafe" transparent opacity={0.62} roughness={0.08} />
      </mesh>
      <ParkBench position={[-4.8, 0.7, 6.4]} rotation={[0, Math.PI * 0.25, 0]} woodMat={mats.woodMat} />
      <ParkBench position={[4.8, 0.7, 6.4]} rotation={[0, -Math.PI * 0.25, 0]} woodMat={mats.woodMat} />

      <WorldInfoBoard
        position={[11.2, 0.7, 10.8]}
        rotation={[0, -0.18, 0]}
        width={9.0}
        height={5.4}
        badge="DESTINATION 02 · UNIVERSITY CAMPUS"
        highlightRight="CGPA: 8.30"
        title={dest.title}
        subtitle={dest.education?.displayInstitution}
        lines={[
          `Duration: ${dest.education?.displayDuration || "2022 – 2026"} | ${dest.education?.displayCgpa || "CGPA: 8.30"}`,
          ...(dest.education?.highlights || []),
        ]}
        tags={["B.Tech CSE", "GIFT Autonomous", "2022–2026", "CGPA 8.30"]}
        accent={dest.accent}
        slateMat={mats.slateMat}
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 3: Three Corporate Buildings with Architectural Facades, Louvers, Skylights & Bollards
 */
function InternshipsDistrictBuildings({ mats, dest, onInspect }) {
  const exps = dest.internships || [];

  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={mats.slateMat} receiveShadow>
        <boxGeometry args={[30.4, 0.6, 16.4]} />
      </mesh>

      {/* Building 1: ASP OL MEDIA */}
      <group position={[-9.8, 0.6, 0]}>
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 8.8, 7.6]} />
          <meshPhysicalMaterial map={mats.coolGlass} roughness={0.12} metalness={0.5} clearcoat={0.8} />
        </mesh>
        {[2.2, 4.6, 7.0].map((sy) => (
          <mesh key={sy} position={[0, sy, 0]} material={mats.stuccoMat}>
            <boxGeometry args={[7.38, 0.24, 7.78]} />
          </mesh>
        ))}
        <mesh position={[0, 1.85, 4.55]} castShadow>
          <boxGeometry args={[4.4, 0.12, 1.8]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.44} roughness={0.08} metalness={0.3} />
        </mesh>
        <mesh position={[0, 8.95, 0]} material={mats.slateMat}>
          <boxGeometry args={[7.5, 0.3, 7.9]} />
        </mesh>
        <mesh position={[-1.4, 9.45, -1.2]} material={mats.slateMat} castShadow>
          <boxGeometry args={[2.4, 0.85, 2.2]} />
        </mesh>
        <mesh position={[1.4, 10.1, 0]} rotation={[0.45, 0.3, 0]}>
          <cylinderGeometry args={[1.4, 0.2, 0.9, 18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        {exps[0] && (
          <WorldInfoBoard
            position={[0, 4.6, 3.98]}
            showPylons={false}
            width={7.0}
            height={4.55}
            badge="INTERNSHIP 01"
            highlightRight={exps[0].duration}
            title={exps[0].company}
            subtitle={`${exps[0].location} · ${exps[0].position}`}
            lines={exps[0].bullets}
            tags={exps[0].tools}
            accent={exps[0].color}
            slateMat={mats.slateMat}
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>

      {/* Building 2: TECHZEX PVT. LTD. */}
      <group position={[0, 0.6, -1.2]}>
        <mesh position={[0, 5.4, 0]} material={mats.slateMat} castShadow receiveShadow>
          <boxGeometry args={[8.0, 10.8, 8.0]} />
        </mesh>
        <mesh position={[0, 5.4, 4.03]}>
          <planeGeometry args={[5.8, 9.8]} />
          <meshPhysicalMaterial map={mats.warmGlass} roughness={0.12} metalness={0.45} clearcoat={0.82} />
        </mesh>
        {[-3.4, -2.5, 2.5, 3.4].map((fx) => (
          <mesh key={fx} position={[fx, 5.4, 4.12]} castShadow>
            <boxGeometry args={[0.24, 10.4, 0.45]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.84} roughness={0.22} />
          </mesh>
        ))}
        <mesh position={[0, 10.95, 0]} material={mats.slateMat} castShadow>
          <boxGeometry args={[8.4, 0.36, 8.4]} />
        </mesh>
        <mesh position={[0, 11.4, 0]} castShadow>
          <boxGeometry args={[5.2, 0.6, 5.2]} />
          <meshPhysicalMaterial color="#c7d2fe" transparent opacity={0.38} roughness={0.06} metalness={0.25} />
        </mesh>
        {exps[1] && (
          <WorldInfoBoard
            position={[0, 5.0, 4.22]}
            showPylons={false}
            width={7.2}
            height={4.65}
            badge="INTERNSHIP 02"
            title={exps[1].company}
            subtitle={`${exps[1].location} · ${exps[1].position}`}
            lines={exps[1].bullets}
            tags={exps[1].tools}
            accent={exps[1].color}
            slateMat={mats.slateMat}
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>

      {/* Building 3: CTTC Bhubaneswar */}
      <group position={[9.8, 0.6, 0.4]}>
        <mesh position={[0, 3.2, 0]} material={mats.stuccoMat} castShadow receiveShadow>
          <boxGeometry args={[7.8, 6.4, 8.2]} />
        </mesh>
        <mesh
          position={[0, 6.4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats.slateMat}
          castShadow
        >
          <cylinderGeometry args={[3.8, 3.8, 8.2, 24, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
        {[-3.2, -1.6, 0, 1.6, 3.2].map((rz) => (
          <mesh key={rz} position={[0, 6.4, rz]}>
            <torusGeometry args={[3.86, 0.08, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
        {/* Industrial safety bollards */}
        {[-3.2, -1.6, 1.6, 3.2].map((bx) => (
          <mesh key={bx} position={[bx, 0.45, 5.2]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.9, 10]} />
            <meshStandardMaterial color="#eab308" roughness={0.5} />
          </mesh>
        ))}
        {exps[2] && (
          <WorldInfoBoard
            position={[0, 3.6, 4.24]}
            showPylons={false}
            width={7.0}
            height={4.55}
            badge="INTERNSHIP 03"
            title={exps[2].company}
            subtitle={`${exps[2].location} · ${exps[2].position}`}
            lines={exps[2].bullets}
            tags={exps[2].tools}
            accent={exps[2].color}
            slateMat={mats.slateMat}
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>
    </group>
  );
}

function SkillHoloNode({ skill, index, total, isSelected, onHoverSkill, registerRef }) {
  const plateTex = useMemo(
    () => createSkillPlateTexture(skill.name, skill.group, skill.color),
    [skill.name, skill.group, skill.color]
  );

  useEffect(() => () => plateTex.dispose(), [plateTex]);

  const ang = (index / total) * Math.PI * 2;
  const rad = index % 2 === 0 ? 10.6 : 12.6;
  const baseX = Math.cos(ang) * rad;
  const baseZ = Math.sin(ang) * rad;

  return (
    <group position={[baseX, index % 2 === 0 ? 0.5 : 1.8, baseZ]}>
      <group ref={registerRef}>
        <mesh
          castShadow
          onPointerOver={(e) => {
            e.stopPropagation();
            onHoverSkill?.(skill);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onHoverSkill?.(skill);
          }}
        >
          <octahedronGeometry args={[isSelected ? 0.92 : 0.72, 1]} />
          <meshStandardMaterial
            color={skill.color}
            emissive={skill.color}
            emissiveIntensity={isSelected ? 2.4 : 1.2}
            roughness={0.18}
            metalness={0.68}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[1.05, 0.04, 8, 28]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>
      <sprite position={[0, 1.62, 0]} scale={[3.8, 1.32, 1]}>
        <spriteMaterial map={plateTex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

/**
 * Dest 4: Architectural Glass Geodesic Conservatory & Tech Stack Lab
 */
function SkillsTechLab({ mats, dest, activeSkill, onHoverSkill, onInspect }) {
  const orbitGroupRef = useRef(null);
  const orbRefs = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = t * 0.14;
    }
    orbRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.position.y = Math.sin(t * 1.8 + idx * 0.7) * 0.42;
      mesh.rotation.y = t * 0.8 + idx;
    });
  });

  return (
    <group>
      <mesh position={[0, 0.25, 0]} material={mats.stuccoMat} receiveShadow castShadow>
        <cylinderGeometry args={[16.2, 16.8, 0.5, 48]} />
      </mesh>
      <mesh position={[0, 0.65, 0]} material={mats.slateMat} receiveShadow castShadow>
        <cylinderGeometry args={[14.2, 14.8, 0.45, 48]} />
      </mesh>
      <mesh position={[0, 6.2, 0]} castShadow>
        <icosahedronGeometry args={[5.35, 2]} />
        <meshPhysicalMaterial
          color="#bae6fd"
          transparent
          opacity={0.3}
          roughness={0.05}
          metalness={0.38}
          clearcoat={1}
        />
      </mesh>
      {[0, 0.65, -0.65, 1.25].map((rx, idx) => (
        <mesh key={idx} position={[0, 6.2, 0]} rotation={[rx, idx * 0.9, 0]}>
          <torusGeometry args={[5.52, 0.11, 10, 48]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[0.9, 1.4, 8.6, 24]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={1.65} />
      </mesh>

      <group ref={orbitGroupRef} position={[0, 3.8, 0]}>
        {WORLD_SKILLS.map((skill, idx) => (
          <SkillHoloNode
            key={skill.name}
            skill={skill}
            index={idx}
            total={WORLD_SKILLS.length}
            isSelected={activeSkill?.name === skill.name}
            onHoverSkill={onHoverSkill}
            registerRef={(el) => {
              orbRefs.current[idx] = el;
            }}
          />
        ))}
      </group>

      <WorldInfoBoard
        position={[0, 0.8, 16.5]}
        width={9.0}
        height={5.0}
        badge={dest.chapterTitle}
        title="Technical Stack & Tools Laboratory"
        subtitle="14 Core Engineering Technologies"
        lines={[
          "Programming: Python · JavaScript",
          "Frontend: HTML5 · CSS3 · React.js · Tailwind CSS · Bootstrap",
          "Backend: Node.js · Express.js",
          "Database: MongoDB · MySQL",
          "Tools: Git · Visual Studio Code · Postman",
        ]}
        tags={["Python", "React.js", "Node.js", "MongoDB", "MySQL", "Git"]}
        accent={dest.accent}
        slateMat={mats.slateMat}
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 5: Project Showcase Tech Park — Realistic Architectural Pavilions, Planters & Benches
 */
function ProjectsTechPark({ mats, dest, onSelectProjectBuilding }) {
  const projects = useMemo(() => dest.projects || [], [dest.projects]);

  const screenTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return projects.map((p) => {
      const src = (p.images && p.images[0]) || p.artwork;
      const tex = loader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }, [projects]);

  useEffect(() => {
    return () => {
      screenTextures.forEach((t) => t.dispose());
    };
  }, [screenTextures]);

  const slots = [
    { pos: [-14, 0, 2], rotY: 0.38, h: 6.4 },
    { pos: [-7, 0, -3], rotY: 0.2, h: 7.4 },
    { pos: [0, 0, -5], rotY: 0, h: 8.6 },
    { pos: [7, 0, -3], rotY: -0.2, h: 7.0 },
    { pos: [14, 0, 2], rotY: -0.38, h: 7.6 },
  ];

  return (
    <group>
      <mesh position={[0, 0.28, -1]} material={mats.slateMat} receiveShadow>
        <boxGeometry args={[36.4, 0.56, 18.4]} />
      </mesh>
      {[-10.5, -3.5, 3.5, 10.5].map((lx) => (
        <group key={lx} position={[lx, 0.62, 4.5]}>
          <mesh material={mats.woodMat} receiveShadow>
            <boxGeometry args={[2.2, 0.28, 2.2]} />
          </mesh>
          <mesh position={[0, 0.45, 0]} material={mats.hedgeMat} castShadow>
            <dodecahedronGeometry args={[0.62, 1]} />
          </mesh>
        </group>
      ))}
      <ParkBench position={[-7, 0.56, 6.2]} woodMat={mats.woodMat} />
      <ParkBench position={[7, 0.56, 6.2]} woodMat={mats.woodMat} />

      {projects.map((proj, idx) => {
        const s = slots[idx] || slots[0];
        const tex = screenTextures[idx];
        return (
          <group
            key={proj.id}
            position={[s.pos[0], 0.56, s.pos[2]]}
            rotation={[0, s.rotY, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectProjectBuilding?.(idx);
            }}
          >
            <mesh position={[0, 0.22, 0]} material={mats.stuccoMat} receiveShadow castShadow>
              <boxGeometry args={[5.9, 0.44, 5.7]} />
            </mesh>
            <mesh position={[0, s.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, s.h, 5.2]} />
              <meshPhysicalMaterial
                map={mats.coolGlass}
                color="#b8cde0"
                metalness={0.46}
                roughness={0.18}
                clearcoat={0.78}
              />
            </mesh>
            {/* Architectural Glass Storefront Canopy & Double Door */}
            <mesh position={[0, 1.05, 2.75]} castShadow>
              <boxGeometry args={[3.2, 0.1, 1.1]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.48} roughness={0.06} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.62, 2.63]}>
              <boxGeometry args={[1.6, 0.85, 0.08]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Architectural Parapet Crown (clean slate fascia + slim accent trim) */}
            <mesh position={[0, s.h + 0.26, 0]} material={mats.slateMat} castShadow>
              <boxGeometry args={[5.8, 0.48, 5.6]} />
            </mesh>
            <mesh position={[0, s.h + 0.02, 2.81]}>
              <boxGeometry args={[5.76, 0.08, 0.05]} />
              <meshStandardMaterial color={proj.color} emissive={proj.color} emissiveIntensity={1.2} />
            </mesh>
            {/* Real Screenshot Preview Display + Anodized Frame */}
            <mesh position={[0, 2.75, 2.72]}>
              <planeGeometry args={[4.6, 2.72]} />
              <meshBasicMaterial map={tex} />
            </mesh>
            <mesh position={[0, 2.75, 2.64]}>
              <boxGeometry args={[4.86, 2.98, 0.09]} />
              <meshStandardMaterial color="#1e293b" metalness={0.84} roughness={0.22} />
            </mesh>

            <WorldInfoBoard
              position={[0, s.h + 2.38, 2.35]}
              showPylons={false}
              width={6.0}
              height={3.7}
              badge={proj.badge}
              title={proj.title}
              subtitle={proj.category}
              lines={proj.features?.length ? proj.features : [proj.description]}
              tags={proj.technologies}
              accent={proj.color}
              slateMat={mats.slateMat}
              onClick={() => onSelectProjectBuilding?.(idx)}
            />
          </group>
        );
      })}
    </group>
  );
}

/**
 * Dest 6: Certifications Museum — Limestone Rotunda, Copper Ribbed Glass Dome & Cupola Lantern
 */
function CertificationsMuseum({ mats, dest, onInspect }) {
  const certs = dest.certifications || [];
  const plaqueRefs = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    plaqueRefs.current.forEach((p, idx) => {
      if (!p) return;
      p.position.y = 3.45 + Math.sin(t * 2 + idx) * 0.14;
    });
  });

  return (
    <group>
      <mesh position={[0, 0.22, 0]} material={mats.slateMat} receiveShadow castShadow>
        <cylinderGeometry args={[14.2, 14.8, 0.44, 52]} />
      </mesh>
      <mesh position={[0, 0.62, 0]} material={mats.stuccoMat} receiveShadow castShadow>
        <cylinderGeometry args={[12.4, 13.0, 0.45, 52]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <group key={i} position={[Math.cos(a) * 10.6, 0.85, Math.sin(a) * 10.6]}>
            <mesh position={[0, 0.25, 0]} material={mats.stuccoMat} castShadow receiveShadow>
              <boxGeometry args={[1.18, 0.5, 1.18]} />
            </mesh>
            <mesh position={[0, 3.65, 0]} material={mats.stuccoMat} castShadow>
              <cylinderGeometry args={[0.38, 0.48, 6.4, 18]} />
            </mesh>
            <mesh position={[0, 6.95, 0]} material={mats.stuccoMat} castShadow>
              <boxGeometry args={[1.14, 0.42, 1.14]} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 8.2, 0]} material={mats.slateMat} castShadow>
        <torusGeometry args={[10.5, 0.55, 12, 52]} />
      </mesh>
      <mesh position={[0, 8.12, 0]}>
        <sphereGeometry args={[10.18, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshPhysicalMaterial
          color="#c7d2fe"
          transparent
          opacity={0.34}
          roughness={0.05}
          metalness={0.24}
          clearcoat={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Oxidized Copper Dome Ribs & Roof Cupola Lantern */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 8.12, 0]} rotation={[0, (i * Math.PI) / 4, 0]}>
          <torusGeometry args={[10.22, 0.1, 8, 36, Math.PI]} />
          <primitive object={mats.copperMat} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 18.3, 0]} material={mats.copperMat} castShadow>
        <cylinderGeometry args={[1.2, 1.4, 1.6, 16]} />
      </mesh>

      {certs.map((c, idx) => {
        const x = (idx - 1) * 5.8;
        return (
          <group key={c.title} position={[x, 0.85, 3.2]}>
            <mesh position={[0, 0.7, 0]} material={mats.slateMat} castShadow>
              <cylinderGeometry args={[1.0, 1.3, 1.4, 24]} />
            </mesh>
            <mesh position={[0, 1.42, 0]}>
              <cylinderGeometry args={[1.05, 1.05, 0.08, 24]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.88} roughness={0.22} />
            </mesh>
            <group
              ref={(el) => {
                plaqueRefs.current[idx] = el;
              }}
              position={[0, 3.2, 0]}
            >
              <WorldInfoBoard
                showPylons={false}
                width={4.6}
                height={3.0}
                badge={c.category}
                title={c.title}
                subtitle={c.issuer}
                lines={[`Verified Achievement · ${c.badge}`, "Click or approach museum to inspect"]}
                tags={[c.badge, "Certified"]}
                accent={c.color}
                slateMat={mats.slateMat}
                onClick={() => onInspect?.(dest.id)}
              />
            </group>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Dest 7: Iconic Tapered Glass Skyscraper, Exoskeleton, Reflecting Pool & Blinking Beacon
 */
function ContactCommunicationTower({ mats, waterNormal, dest, onInspect }) {
  const beaconRingRef = useRef(null);
  const aviationLightRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beaconRingRef.current) {
      beaconRingRef.current.rotation.y = t * 0.55;
    }
    if (aviationLightRef.current) {
      aviationLightRef.current.emissiveIntensity = Math.sin(t * 3.8) > 0.2 ? 4.2 : 0.35;
    }
  });

  return (
    <group>
      <mesh position={[0, 0.45, 0]} material={mats.slateMat} receiveShadow castShadow>
        <cylinderGeometry args={[13.2, 14.8, 0.9, 36]} />
      </mesh>
      {/* Entry Reflecting Pool */}
      <mesh position={[0, 0.94, 8.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12.5, 3.8]} />
        <meshPhysicalMaterial
          color="#0e7490"
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughness={0.05}
          metalness={0.32}
          clearcoat={1}
        />
      </mesh>
      {/* Supported Entry Glass Canopy */}
      <mesh position={[0, 3.6, 7.6]} castShadow>
        <boxGeometry args={[8.4, 0.24, 3.2]} />
        <meshPhysicalMaterial color="#a7f3d0" transparent opacity={0.46} roughness={0.08} metalness={0.35} />
      </mesh>
      {[-3.6, 3.6].map((cx) => (
        <mesh key={cx} position={[cx, 2.25, 8.9]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 2.7, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.86} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0, 12.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[5.4, 7.2, 24, 8]} />
        <meshPhysicalMaterial map={mats.warmGlass} roughness={0.1} metalness={0.56} clearcoat={0.92} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const rMid = 6.32;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * rMid, 12.5, Math.sin(ang) * rMid]}
            rotation={[Math.sin(ang) * 0.075, -ang, -Math.cos(ang) * 0.075]}
            castShadow
          >
            <boxGeometry args={[0.24, 24.1, 0.36]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
          </mesh>
        );
      })}
      {/* Rooftop Mechanical Penthouse */}
      <mesh position={[0, 25.0, 0]} material={mats.slateMat} castShadow>
        <cylinderGeometry args={[4.4, 4.8, 1.4, 8]} />
      </mesh>
      <group ref={beaconRingRef} position={[0, 21.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[5.98, 0.2, 12, 42]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.65} />
        </mesh>
      </group>
      <mesh position={[0, 29.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.65, 11, 14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
      </mesh>
      {/* Blinking Aviation Safety Beacon */}
      <mesh position={[0, 35.2, 0]}>
        <sphereGeometry args={[0.52, 16, 16]} />
        <meshStandardMaterial
          ref={aviationLightRef}
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={3.5}
        />
      </mesh>

      <WorldInfoBoard
        position={[0, 0.9, 12.2]}
        width={9.2}
        height={5.4}
        badge={dest.chapterTitle}
        title={dest.title}
        subtitle={dest.outroQuote}
        lines={[
          `Email: ${dest.contact?.email}`,
          `Phone: ${dest.contact?.phone}`,
          `GitHub: ${dest.contact?.github}`,
          `LinkedIn: ${dest.contact?.linkedin}`,
          dest.outroThanks,
        ]}
        tags={["Email", "Phone 9938776630", "LinkedIn", "GitHub"]}
        accent={dest.accent}
        slateMat={mats.slateMat}
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Renders all 7 Portfolio Destination Landmarks with seasonal snow-capped PBR architecture.
 */
export function DestinationDistricts({
  activeDestId,
  activeSkill,
  onHoverSkill,
  onInspectDestination,
  onSelectProjectBuilding,
}) {
  const assets = useMemo(() => {
    const warmGlass = createFacadeGlassTexture("#143258", true);
    const coolGlass = createFacadeGlassTexture("#0d2342", false);
    const stucco = createStuccoPbrMaps("#e8e4dc", 3);
    const slate = createStuccoPbrMaps("#303844", 3);
    const wood = createWoodPbrMaps(3, 2);
    const brick = createBrickPbrMaps(5, 3);
    const waterNormal = createWaterNormalMap(5);

    const stuccoMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: stucco.map,
        bumpMap: stucco.bumpMap,
        bumpScale: 0.03,
        roughness: 0.72,
      }),
      { kind: "architecture", snowStrength: 0.95, wetStrength: 0.6 }
    );
    const slateMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: slate.map,
        bumpMap: slate.bumpMap,
        bumpScale: 0.035,
        roughness: 0.54,
        metalness: 0.28,
      }),
      { kind: "roof", snowStrength: 1.0, wetStrength: 0.72 }
    );
    const woodMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: wood.map,
        bumpMap: wood.bumpMap,
        bumpScale: 0.04,
        roughness: 0.74,
      }),
      { kind: "architecture", snowStrength: 0.85, wetStrength: 0.7 }
    );
    const brickMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({
        map: brick.map,
        bumpMap: brick.bumpMap,
        bumpScale: 0.055,
        roughness: 0.84,
      }),
      { kind: "architecture", snowStrength: 0.88, wetStrength: 0.68 }
    );
    const hedgeTex = createFoliageCanopyTexture("#1c4d27", "#2e7a36", "#64b247", { opaque: true });
    const hedgeMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ map: hedgeTex, roughness: 0.88 }),
      { kind: "foliage", snowStrength: 0.95, wetStrength: 0.62 }
    );
    const copperMat = applySeasonalShader(
      new THREE.MeshStandardMaterial({ color: "#2b5e61", roughness: 0.44, metalness: 0.48 }),
      { kind: "roof", snowStrength: 0.92, wetStrength: 0.68 }
    );

    return {
      warmGlass,
      coolGlass,
      stucco,
      slate,
      wood,
      brick,
      waterNormal,
      hedgeTex,
      stuccoMat,
      slateMat,
      woodMat,
      brickMat,
      hedgeMat,
      copperMat,
    };
  }, []);

  const waterNormalRef = useRef(null);

  useEffect(() => {
    waterNormalRef.current = assets.waterNormal;
    return () => {
      waterNormalRef.current = null;
      assets.warmGlass.dispose();
      assets.coolGlass.dispose();
      assets.stucco.map.dispose();
      assets.stucco.bumpMap.dispose();
      assets.slate.map.dispose();
      assets.slate.bumpMap.dispose();
      assets.wood.map.dispose();
      assets.wood.bumpMap.dispose();
      assets.brick.map.dispose();
      assets.brick.bumpMap.dispose();
      assets.waterNormal.dispose();
      assets.hedgeTex.dispose();
      assets.stuccoMat.dispose();
      assets.slateMat.dispose();
      assets.woodMat.dispose();
      assets.brickMat.dispose();
      assets.hedgeMat.dispose();
      assets.copperMat.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const wn = waterNormalRef.current;
    if (wn) {
      wn.offset.x += dt * 0.03;
      wn.offset.y += dt * 0.02;
    }
  });

  return (
    <group>
      {WORLD_DESTINATIONS.map((dest) => (
        <group key={dest.id}>
          <DestinationPlazaBeacon
            dest={dest}
            activeDestId={activeDestId}
            slateMat={assets.slateMat}
            onInspectDestination={onInspectDestination}
          />
          <group position={dest.buildingPos} rotation={[0, dest.buildingYaw, 0]}>
            <GltfModelSlot slotKey={`dest-${dest.id}`}>
              {dest.id === "about" && (
                <AboutVillaBuilding
                  mats={assets}
                  waterNormal={assets.waterNormal}
                  dest={dest}
                  onInspect={onInspectDestination}
                />
              )}
              {dest.id === "education" && (
                <UniversityCampusBuilding
                  mats={assets}
                  waterNormal={assets.waterNormal}
                  dest={dest}
                  onInspect={onInspectDestination}
                />
              )}
              {dest.id === "internships" && (
                <InternshipsDistrictBuildings
                  mats={assets}
                  dest={dest}
                  onInspect={onInspectDestination}
                />
              )}
              {dest.id === "skills" && (
                <SkillsTechLab
                  mats={assets}
                  dest={dest}
                  activeSkill={activeSkill}
                  onHoverSkill={onHoverSkill}
                  onInspect={onInspectDestination}
                />
              )}
              {dest.id === "projects" && (
                <ProjectsTechPark
                  mats={assets}
                  dest={dest}
                  onSelectProjectBuilding={onSelectProjectBuilding}
                />
              )}
              {dest.id === "certifications" && (
                <CertificationsMuseum mats={assets} dest={dest} onInspect={onInspectDestination} />
              )}
              {dest.id === "contact" && (
                <ContactCommunicationTower
                  mats={assets}
                  waterNormal={assets.waterNormal}
                  dest={dest}
                  onInspect={onInspectDestination}
                />
              )}
            </GltfModelSlot>
          </group>
        </group>
      ))}
    </group>
  );
}
