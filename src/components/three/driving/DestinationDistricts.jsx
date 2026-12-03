import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PROFILE } from "../../../constants/portfolioData";
import { WORLD_DESTINATIONS, WORLD_SKILLS, getDestinationBannerPose } from "../../../constants/drivingWorldData";
import { GltfModelSlot } from "./GltfModelSlot";
import {
  createArchitecturalWoodTexture,
  createBannerSignTexture,
  createBrickFacadeTexture,
  createConcreteStuccoTexture,
  createDetailedInfoBoardTexture,
  createFacadeGlassTexture,
  createSkillPlateTexture,
} from "./drivingTextures";

/**
 * Reusable Illuminated 3D Architectural Monument Display Board — prints real resume facts directly
 * in 3D space so visitors see every section, internship, project & contact detail while driving!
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
              <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.62, 0.44, 0.62]} />
                <meshStandardMaterial color="#334155" roughness={0.78} />
              </mesh>
              <mesh position={[0, panelY * 0.5, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.15, panelY, 10]} />
                <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </>
      )}
      <group position={[0, panelY, 0]}>
        <mesh castShadow>
          <boxGeometry args={[width + 0.26, height + 0.26, 0.22]} />
          <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.24} />
        </mesh>
        <mesh
          position={[0, 0, 0.12]}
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
        <mesh position={[0, 0, -0.12]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} />
        </mesh>
      </group>
    </group>
  );
}

function DestinationPlazaBeacon({ dest, activeDestId, onInspectDestination }) {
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
      const s = isNear ? 1.08 + Math.sin(t * 4) * 0.05 : 1 + Math.sin(t * 2) * 0.025;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      <group position={dest.stopPos}>
        <mesh
          ref={ringRef}
          position={[0, 0.06, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onInspectDestination?.(dest.id);
          }}
        >
          <ringGeometry args={[3.4, 4.15, 48]} />
          <meshBasicMaterial color={dest.accent} transparent opacity={0.88} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.35, 36]} />
          <meshBasicMaterial color={dest.accent} transparent opacity={0.14} />
        </mesh>
      </group>

      {/* Banner Positioned Strictly on Outward Plaza Side Flank with Stone Footings */}
      <group position={[bannerPose.x, 0, bannerPose.z]} rotation={[0, bannerPose.yaw, 0]}>
        {[-2.2, 2.2].map((bx) => (
          <group key={bx} position={[bx, 0, 0]}>
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.56, 0.4, 0.56]} />
              <meshStandardMaterial color="#475569" roughness={0.8} />
            </mesh>
            <mesh position={[0, 2.1, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.14, 4.2, 10]} />
              <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 4.55, 0]} castShadow>
          <boxGeometry args={[5.38, 0.16, 0.32]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[5.2, 1.75, 0.24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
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
 * Dest 1: Modern Cantilevered Residence + Full About Me Portrait & Resume Monument
 */
function AboutVillaBuilding({ glassTex, mats, dest, onInspect }) {
  const portraitTex = useMemo(() => {
    const t = new THREE.TextureLoader().load(PROFILE.photo);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useEffect(() => () => portraitTex.dispose(), [portraitTex]);

  return (
    <group>
      {/* Travertine Granite Plinth & Front Entry Steps */}
      <mesh position={[0, 0.45, 0]} receiveShadow castShadow>
        <boxGeometry args={[18, 0.9, 13]} />
        <meshStandardMaterial map={mats.slate} roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.25, 6.75]} receiveShadow>
        <boxGeometry args={[7.8, 0.5, 0.7]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.75} />
      </mesh>

      {/* Main Ground Villa Floor + Cedar Timber Feature Cladding */}
      <mesh position={[-2, 3.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[12, 4.4, 10]} />
        <meshPhysicalMaterial map={glassTex} metalness={0.38} roughness={0.14} clearcoat={0.8} />
      </mesh>
      <mesh position={[-6.2, 3.1, 5.04]} castShadow>
        <boxGeometry args={[3.4, 4.3, 0.12]} />
        <meshStandardMaterial map={mats.wood} roughness={0.68} />
      </mesh>

      {/* Cantilevered Upper Studio Wing + Cedar Soffits */}
      <mesh position={[1.8, 6.9, 0.6]} castShadow receiveShadow>
        <boxGeometry args={[15, 3.4, 9]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.54} />
      </mesh>
      <mesh position={[5.6, 5.16, 0.6]}>
        <boxGeometry args={[7.4, 0.16, 8.8]} />
        <meshStandardMaterial map={mats.wood} roughness={0.7} />
      </mesh>
      <mesh position={[1.8, 6.9, 5.14]}>
        <planeGeometry args={[13.6, 2.7]} />
        <meshPhysicalMaterial
          color="#bae6fd"
          emissive="#0284c7"
          emissiveIntensity={0.42}
          roughness={0.08}
          metalness={0.3}
          clearcoat={0.9}
        />
      </mesh>
      {[-3.4, -0.8, 1.8, 4.4, 7.0].map((mx) => (
        <mesh key={mx} position={[mx, 6.9, 5.18]}>
          <boxGeometry args={[0.1, 2.8, 0.08]} />
          <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      {[5.8, -5.8].map((px) => (
        <mesh key={px} position={[px, 2.9, 4.2]} castShadow>
          <cylinderGeometry args={[0.25, 0.28, 4.4, 14]} />
          <meshStandardMaterial color="#27272a" metalness={0.82} roughness={0.24} />
        </mesh>
      ))}

      {/* Coping Stone Infinity Pool Edge + Shimmering Water */}
      <mesh position={[0, 0.92, 5.2]} receiveShadow>
        <boxGeometry args={[12.2, 0.12, 3.4]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.99, 5.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11.4, 2.65]} />
        <meshPhysicalMaterial color="#0284c7" roughness={0.05} metalness={0.45} clearcoat={1} />
      </mesh>

      {/* Architectural Roof Fascia */}
      <mesh position={[1.8, 8.72, 0.6]} castShadow>
        <boxGeometry args={[15.3, 0.24, 9.3]} />
        <meshStandardMaterial map={mats.slate} metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[1.8, 8.6, 5.25]}>
        <boxGeometry args={[15.1, 0.1, 0.1]} />
        <meshStandardMaterial color={dest.accent} emissive={dest.accent} emissiveIntensity={1.2} />
      </mesh>

      {/* Landscaped Limestone Planters + Multi-Lobe Foliage + Portrait Pedestal */}
      {[-7.4, 7.4].map((hx) => (
        <group key={hx} position={[hx, 0.9, 5.8]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.56, 1.3]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.82} />
          </mesh>
          {[-0.65, 0, 0.65].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.72, 0]} castShadow>
              <dodecahedronGeometry args={[0.42, 1]} />
              <meshStandardMaterial color={idx === 1 ? "#2b6b33" : "#1f5429"} roughness={0.88} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-5.4, 2.5, 5.15]} castShadow>
        <boxGeometry args={[2.56, 2.86, 0.18]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[-5.4, 2.5, 5.26]}>
        <planeGeometry args={[2.2, 2.5]} />
        <meshBasicMaterial map={portraitTex} />
      </mesh>

      {/* Live 3D Printed About Me Bio Monument Right Facing Driver */}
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
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 2: GIFT Autonomous University Campus — Entrance Arch, Animated Fountain & Info Monument
 */
function UniversityCampusBuilding({ glassTex, mats, dest, onInspect }) {
  const waterJetRef = useRef(null);
  const gateBannerTex = useMemo(
    () => createBannerSignTexture("ESTD · BHUBANESWAR", "GIFT AUTONOMOUS CAMPUS", "#fbbf24"),
    []
  );

  useEffect(() => () => gateBannerTex.dispose(), [gateBannerTex]);

  useFrame((state) => {
    if (waterJetRef.current) {
      waterJetRef.current.scale.y = 0.85 + Math.sin(state.clock.elapsedTime * 5) * 0.25;
    }
  });

  return (
    <group>
      {/* Sandstone Campus Courtyard Plinth */}
      <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[28, 0.7, 22]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.78} />
      </mesh>
      {/* Kiln-Fired Red Brick Academic Building + Limestone Cornice Trim */}
      <mesh position={[0, 4.8, -3.5]} castShadow receiveShadow>
        <boxGeometry args={[20.2, 8.2, 8.6]} />
        <meshStandardMaterial map={mats.brick} roughness={0.84} />
      </mesh>
      <mesh position={[0, 9.05, -3.5]} castShadow>
        <boxGeometry args={[21.0, 0.55, 9.2]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.62} />
      </mesh>
      <mesh position={[0, 4.8, 0.84]}>
        <planeGeometry args={[18, 6.8]} />
        <meshPhysicalMaterial map={glassTex} roughness={0.14} metalness={0.35} clearcoat={0.75} />
      </mesh>

      {/* Brick Clock Tower with Sandstone Trim & Oxidized Copper Spire */}
      <mesh position={[0, 12.1, -2.5]} castShadow>
        <boxGeometry args={[4.4, 6.2, 4.4]} />
        <meshStandardMaterial map={mats.brick} roughness={0.82} />
      </mesh>
      <mesh position={[0, 15.25, -2.5]} castShadow>
        <boxGeometry args={[4.8, 0.45, 4.8]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.6} />
      </mesh>
      <mesh position={[0, 17.1, -2.5]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.5, 3.6, 4]} />
        <meshStandardMaterial color="#1f4e52" roughness={0.42} metalness={0.48} />
      </mesh>
      <mesh position={[0, 12.5, -0.24]}>
        <circleGeometry args={[1.25, 24]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.25} />
      </mesh>
      <mesh position={[0, 12.5, -0.22]}>
        <ringGeometry args={[1.2, 1.38, 28]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Fluted Sandstone Colonnade with Square Capitals & Bases */}
      {[-7.5, -5, -2.5, 2.5, 5, 7.5].map((cx) => (
        <group key={cx} position={[cx, 0.7, 1.8]}>
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.95, 0.5, 0.95]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.72} />
          </mesh>
          <mesh position={[0, 3.3, 0]} castShadow>
            <cylinderGeometry args={[0.31, 0.37, 5.8, 12]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.55} />
          </mesh>
          <mesh position={[0, 6.3, 0]} castShadow>
            <boxGeometry args={[0.92, 0.36, 0.92]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.62} />
          </mesh>
        </group>
      ))}

      {/* Grand University Brick Entrance Piers & Arch Nameplate */}
      {[-5.5, 5.5].map((gx) => (
        <group key={gx} position={[gx, 0.7, 11.2]}>
          <mesh position={[0, 3.0, 0]} castShadow>
            <boxGeometry args={[1.7, 6.0, 1.7]} />
            <meshStandardMaterial map={mats.brick} roughness={0.82} />
          </mesh>
          <mesh position={[0, 6.15, 0]} castShadow>
            <boxGeometry args={[2.0, 0.36, 2.0]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.65} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 6.7, 11.2]} castShadow>
        <boxGeometry args={[12.8, 0.9, 1.3]} />
        <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh position={[0, 6.85, 12.22]} castShadow>
        <boxGeometry args={[7.8, 2.45, 0.24]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 6.85, 12.36]}>
        <planeGeometry args={[7.4, 2.22]} />
        <meshBasicMaterial map={gateBannerTex} />
      </mesh>

      {/* Limestone Courtyard Fountain with Animated Water Plume */}
      <mesh position={[0, 0.9, 6.2]} receiveShadow castShadow>
        <cylinderGeometry args={[2.5, 2.85, 0.58, 28]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.22, 6.2]}>
        <cylinderGeometry args={[2.1, 2.1, 0.1, 28]} />
        <meshPhysicalMaterial color="#0284c7" roughness={0.05} metalness={0.4} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.5, 6.2]} castShadow>
        <cylinderGeometry args={[0.35, 0.45, 0.65, 16]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.6} />
      </mesh>
      <mesh ref={waterJetRef} position={[0, 2.25, 6.2]}>
        <coneGeometry args={[0.58, 1.75, 14]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.1} />
      </mesh>

      {/* Full Campus Degree & CGPA Monument Right Next to Main Gate (Zero Pillar Overlap) */}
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
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 3: Three Corporate Buildings, EACH with its own 3D Architectural Experience Board
 */
function InternshipsDistrictBuildings({ glassTex, mats, dest, onInspect }) {
  const exps = dest.internships || [];

  return (
    <group>
      <mesh position={[0, 0.3, 0]} receiveShadow>
        <boxGeometry args={[30.4, 0.6, 16.4]} />
        <meshStandardMaterial map={mats.slate} roughness={0.75} />
      </mesh>

      {/* Building 1: ASP OL MEDIA (Curtain-Wall Office Tower + Canopy & Rooftop Telemetry Dish) */}
      <group position={[-9.8, 0.6, 0]}>
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 8.8, 7.6]} />
          <meshPhysicalMaterial map={glassTex} roughness={0.14} metalness={0.48} clearcoat={0.75} />
        </mesh>
        {[2.2, 4.6, 7.0].map((sy) => (
          <mesh key={sy} position={[0, sy, 0]}>
            <boxGeometry args={[7.36, 0.22, 7.76]} />
            <meshStandardMaterial map={mats.stucco} roughness={0.55} />
          </mesh>
        ))}
        {/* Glass Entry Canopy & Rooftop HVAC Mechanical Housing */}
        <mesh position={[0, 1.85, 4.55]} castShadow>
          <boxGeometry args={[4.4, 0.12, 1.8]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.45} roughness={0.08} metalness={0.3} />
        </mesh>
        <mesh position={[0, 8.95, 0]}>
          <boxGeometry args={[7.5, 0.28, 7.9]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.35} />
        </mesh>
        <mesh position={[-1.4, 9.45, -1.2]} castShadow>
          <boxGeometry args={[2.4, 0.85, 2.2]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh position={[1.4, 10.1, 0]} rotation={[0.45, 0.3, 0]}>
          <cylinderGeometry args={[1.4, 0.2, 0.9, 18]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        {exps[0] && (
          <WorldInfoBoard
            position={[0, 4.6, 4.45]}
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
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>

      {/* Building 2: TECHZEX PVT. LTD. (Anodized R&D Headquarters + Vertical Sun Louvers) */}
      <group position={[0, 0.6, -1.2]}>
        <mesh position={[0, 5.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.0, 10.8, 8.0]} />
          <meshPhysicalMaterial map={mats.slate} color="#312e81" roughness={0.28} metalness={0.58} clearcoat={0.5} />
        </mesh>
        {[-3.4, -2.5, 2.5, 3.4].map((fx) => (
          <mesh key={fx} position={[fx, 5.4, 4.1]} castShadow>
            <boxGeometry args={[0.24, 10.4, 0.45]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.22} />
          </mesh>
        ))}
        <mesh position={[0, 10.95, 0]} castShadow>
          <boxGeometry args={[8.3, 0.34, 8.3]} />
          <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 11.4, 0]} castShadow>
          <boxGeometry args={[5.2, 0.6, 5.2]} />
          <meshPhysicalMaterial color="#c7d2fe" transparent opacity={0.4} roughness={0.06} metalness={0.25} />
        </mesh>
        {exps[1] && (
          <WorldInfoBoard
            position={[0, 5.0, 4.65]}
            showPylons={false}
            width={7.2}
            height={4.65}
            badge="INTERNSHIP 02"
            title={exps[1].company}
            subtitle={`${exps[1].location} · ${exps[1].position}`}
            lines={exps[1].bullets}
            tags={exps[1].tools}
            accent={exps[1].color}
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>

      {/* Building 3: CTTC Bhubaneswar (Industrial AI Vision Lab & Ribbed Barrel Hangar) */}
      <group position={[9.8, 0.6, 0.4]}>
        <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 6.4, 8.2]} />
          <meshStandardMaterial map={mats.stucco} color="#64748b" roughness={0.62} metalness={0.35} />
        </mesh>
        <mesh position={[0, 6.4, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[3.8, 3.8, 8.2, 22, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial map={mats.slate} roughness={0.38} metalness={0.68} />
        </mesh>
        {[-3.2, -1.6, 0, 1.6, 3.2].map((rz) => (
          <mesh key={rz} position={[0, 6.4, rz]}>
            <torusGeometry args={[3.86, 0.08, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
        <mesh position={[0, 7.35, 4.2]}>
          <torusGeometry args={[1.05, 0.14, 12, 32]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.65} />
        </mesh>
        {exps[2] && (
          <WorldInfoBoard
            position={[0, 3.6, 4.55]}
            showPylons={false}
            width={7.0}
            height={4.55}
            badge="INTERNSHIP 03"
            title={exps[2].company}
            subtitle={`${exps[2].location} · ${exps[2].position}`}
            lines={exps[2].bullets}
            tags={exps[2].tools}
            accent={exps[2].color}
            onClick={() => onInspect?.(dest.id)}
          />
        )}
      </group>
    </group>
  );
}

/**
 * Single Orbiting Hologram Node with permanent floating 3D Name Plate above it.
 */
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
            emissiveIntensity={isSelected ? 2.6 : 1.35}
            roughness={0.18}
            metalness={0.65}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[1.05, 0.045, 8, 24]} />
          <meshBasicMaterial color={skill.color} />
        </mesh>
      </group>
      {/* Always-visible 3D Name Plate Sprite Above Hologram */}
      <sprite position={[0, 1.62, 0]} scale={[3.8, 1.32, 1]}>
        <spriteMaterial map={plateTex} transparent />
      </sprite>
    </group>
  );
}

/**
 * Dest 4: Futuristic Technology Laboratory with 14 Interactive Floating Skill Orbs + Main 3D Stack Monument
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
      mesh.position.y = Math.sin(t * 1.8 + idx * 0.7) * 0.45;
      mesh.rotation.y = t * 0.8 + idx;
    });
  });

  return (
    <group>
      {/* Two-Tier Granite & Brushed Metal Laboratory Plinth */}
      <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[16.2, 16.8, 0.5, 48]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.65, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[14.2, 14.8, 0.45, 48]} />
        <meshStandardMaterial map={mats.slate} metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[10.5, 11.4, 48]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      {/* Glazed Geodesic Dome + Structural Brushed Aluminum Frame Ribs */}
      <mesh position={[0, 4.2, 0]} castShadow>
        <icosahedronGeometry args={[5.8, 2]} />
        <meshPhysicalMaterial color="#0284c7" transparent opacity={0.32} roughness={0.06} metalness={0.35} clearcoat={1} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <icosahedronGeometry args={[5.92, 2]} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.48} />
      </mesh>
      {[0, 0.85, -0.85].map((rx, idx) => (
        <mesh key={idx} position={[0, 4.2, 0]} rotation={[rx, idx * 0.9, 0]}>
          <torusGeometry args={[6.0, 0.09, 10, 42]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}
      <mesh position={[0, 4.6, 0]}>
        <cylinderGeometry args={[0.9, 1.4, 8.2, 20]} />
        <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={2.0} />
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
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Dest 5: Project Showcase Tech Park — 5 Individual Buildings Showing BOTH Screenshot AND Full Info Spec Board in 3D!
 */
function ProjectsTechPark({ glassTex, mats, dest, onSelectProjectBuilding }) {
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
      {/* Tech Park Paved Stone Podium + Decorative Timber Median Strips */}
      <mesh position={[0, 0.28, -1]} receiveShadow>
        <boxGeometry args={[36.4, 0.56, 18.4]} />
        <meshStandardMaterial map={mats.slate} roughness={0.68} metalness={0.22} />
      </mesh>
      {[-10.5, -3.5, 3.5, 10.5].map((lx) => (
        <mesh key={lx} position={[lx, 0.62, 4.2]} receiveShadow>
          <boxGeometry args={[2.2, 0.24, 2.2]} />
          <meshStandardMaterial map={mats.wood} roughness={0.75} />
        </mesh>
      ))}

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
            {/* Granite Pavilion Base Plinth & Curtain-Glass Atrium Body */}
            <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
              <boxGeometry args={[5.9, 0.44, 5.7]} />
              <meshStandardMaterial map={mats.stucco} roughness={0.72} />
            </mesh>
            <mesh position={[0, s.h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, s.h, 5.2]} />
              <meshPhysicalMaterial
                map={glassTex}
                color="#1e293b"
                metalness={0.48}
                roughness={0.22}
                clearcoat={0.6}
              />
            </mesh>
            {/* Cantilevered Glass Storefront Entrance Canopy + Entrance Doorway */}
            <mesh position={[0, 1.05, 2.75]} castShadow>
              <boxGeometry args={[3.2, 0.1, 1.1]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.5} roughness={0.06} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.62, 2.63]}>
              <boxGeometry args={[1.6, 0.85, 0.08]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Architectural Roofline Crown */}
            <mesh position={[0, s.h + 0.35, 0]} castShadow>
              {idx === 1 ? (
                <cylinderGeometry args={[2.2, 2.8, 0.8, 8]} />
              ) : idx === 4 ? (
                <cylinderGeometry args={[2.4, 2.4, 0.6, 22]} />
              ) : (
                <boxGeometry args={[5.75, 0.46, 5.55]} />
              )}
              <meshStandardMaterial color={proj.color} emissive={proj.color} emissiveIntensity={1.15} />
            </mesh>
            {/* Real Screenshot Preview Display + Beveled Frame */}
            <mesh position={[0, 2.75, 2.68]}>
              <planeGeometry args={[4.6, 2.72]} />
              <meshBasicMaterial map={tex} />
            </mesh>
            <mesh position={[0, 2.75, 2.63]}>
              <boxGeometry args={[4.86, 2.98, 0.08]} />
              <meshStandardMaterial color={proj.color} metalness={0.85} roughness={0.22} />
            </mesh>

            {/* Full Project Details Board Mounted Directly Above Each Building */}
            <WorldInfoBoard
              position={[0, s.h + 2.05, 2.35]}
              showPylons={false}
              width={6.0}
              height={3.7}
              badge={proj.badge}
              title={proj.title}
              subtitle={proj.category}
              lines={proj.features?.length ? proj.features : [proj.description]}
              tags={proj.technologies}
              accent={proj.color}
              onClick={() => onSelectProjectBuilding?.(idx)}
            />
          </group>
        );
      })}
    </group>
  );
}

/**
 * Dest 6: Certifications Museum — Limestone Rotunda Colonade & Glazed Dome + Floating Plaques
 */
function CertificationsMuseum({ mats, dest, onInspect }) {
  const certs = dest.certifications || [];
  const plaqueRefs = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    plaqueRefs.current.forEach((p, idx) => {
      if (!p) return;
      p.position.y = 3.2 + Math.sin(t * 2 + idx) * 0.22;
    });
  });

  return (
    <group>
      {/* Stepped Travertine Museum Plinth */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[14.2, 14.8, 0.44, 48]} />
        <meshStandardMaterial map={mats.slate} roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.62, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[12.4, 13.0, 0.45, 48]} />
        <meshStandardMaterial map={mats.stucco} roughness={0.55} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <group key={i} position={[Math.cos(a) * 10.6, 0.85, Math.sin(a) * 10.6]}>
            <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.5, 1.15]} />
              <meshStandardMaterial map={mats.stucco} roughness={0.68} />
            </mesh>
            <mesh position={[0, 3.65, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.48, 6.4, 14]} />
              <meshStandardMaterial map={mats.stucco} roughness={0.48} />
            </mesh>
            <mesh position={[0, 6.95, 0]} castShadow>
              <boxGeometry args={[1.1, 0.42, 1.1]} />
              <meshStandardMaterial map={mats.stucco} roughness={0.62} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 8.2, 0]} castShadow>
        <torusGeometry args={[10.5, 0.55, 12, 48]} />
        <meshStandardMaterial map={mats.slate} metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh position={[0, 8.3, 0]}>
        <sphereGeometry args={[9.8, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshPhysicalMaterial color="#c7d2fe" transparent opacity={0.32} roughness={0.06} metalness={0.25} clearcoat={1} />
      </mesh>

      {certs.map((c, idx) => {
        const x = (idx - 1) * 5.8;
        return (
          <group key={c.title} position={[x, 0.85, 3.2]}>
            <mesh position={[0, 0.7, 0]} castShadow>
              <cylinderGeometry args={[1.0, 1.3, 1.4, 20]} />
              <meshStandardMaterial map={mats.slate} metalness={0.72} roughness={0.28} />
            </mesh>
            <mesh position={[0, 1.42, 0]}>
              <cylinderGeometry args={[1.05, 1.05, 0.08, 20]} />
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
 * Dest 7: Iconic Octagonal Glass Skyscraper with Structural Exoskeleton & Marquee Plaza
 */
function ContactCommunicationTower({ glassTex, mats, dest, onInspect }) {
  const beaconRingRef = useRef(null);

  useFrame((state) => {
    if (beaconRingRef.current) {
      beaconRingRef.current.rotation.y = state.clock.elapsedTime * 0.65;
    }
  });

  return (
    <group>
      <mesh position={[0, 0.45, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[13.2, 14.8, 0.9, 32]} />
        <meshStandardMaterial map={mats.slate} roughness={0.62} metalness={0.38} />
      </mesh>
      {/* Grand Entry Canopy Marquee & Twin Steel Columns */}
      <mesh position={[0, 3.6, 7.8]} castShadow>
        <boxGeometry args={[8.4, 0.24, 3.2]} />
        <meshPhysicalMaterial color="#a7f3d0" transparent opacity={0.48} roughness={0.08} metalness={0.35} />
      </mesh>
      <mesh position={[0, 12.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[5.4, 7.2, 24, 8]} />
        <meshPhysicalMaterial map={glassTex} roughness={0.12} metalness={0.65} clearcoat={0.9} />
      </mesh>
      {/* Architectural Exterior Structural Steel Corner Fins */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * 6.3, 12.5, Math.sin(ang) * 6.3]}
            rotation={[0, -ang, 0]}
            castShadow
          >
            <boxGeometry args={[0.24, 24, 0.35]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.86} roughness={0.22} />
          </mesh>
        );
      })}
      <group ref={beaconRingRef} position={[0, 21.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[6.9, 0.25, 12, 36]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={2.0} />
        </mesh>
      </group>
      <mesh position={[0, 29.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.65, 11, 12]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, 35.2, 0]}>
        <sphereGeometry args={[0.65, 16, 16]} />
        <meshStandardMaterial color="#6ee7b7" emissive="#10b981" emissiveIntensity={3.2} />
      </mesh>

      <WorldInfoBoard
        position={[0, 0.9, 10.2]}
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
        onClick={() => onInspect?.(dest.id)}
      />
    </group>
  );
}

/**
 * Renders all 7 Portfolio Destination Landmarks & On-Site Readable 3D Info Monuments.
 */
export function DestinationDistricts({
  activeDestId,
  activeSkill,
  onHoverSkill,
  onInspectDestination,
  onSelectProjectBuilding,
}) {
  const mats = useMemo(() => {
    const warmGlass = createFacadeGlassTexture("#143258", true);
    const coolGlass = createFacadeGlassTexture("#0d2342", false);
    const stucco = createConcreteStuccoTexture("#eae7e0", 3);
    const slate = createConcreteStuccoTexture("#313a46", 3);
    const wood = createArchitecturalWoodTexture(3, 2);
    const brick = createBrickFacadeTexture(5, 3);
    return { warmGlass, coolGlass, stucco, slate, wood, brick };
  }, []);

  useEffect(() => {
    return () => {
      mats.warmGlass.dispose();
      mats.coolGlass.dispose();
      mats.stucco.dispose();
      mats.slate.dispose();
      mats.wood.dispose();
      mats.brick.dispose();
    };
  }, [mats]);

  return (
    <group>
      {WORLD_DESTINATIONS.map((dest) => (
        <group key={dest.id}>
          <DestinationPlazaBeacon
            dest={dest}
            activeDestId={activeDestId}
            onInspectDestination={onInspectDestination}
          />
          <group position={dest.buildingPos} rotation={[0, dest.buildingYaw, 0]}>
            <GltfModelSlot slotKey={`dest-${dest.id}`}>
              {dest.id === "about" && (
                <AboutVillaBuilding glassTex={mats.warmGlass} mats={mats} dest={dest} onInspect={onInspectDestination} />
              )}
              {dest.id === "education" && (
                <UniversityCampusBuilding glassTex={mats.coolGlass} mats={mats} dest={dest} onInspect={onInspectDestination} />
              )}
              {dest.id === "internships" && (
                <InternshipsDistrictBuildings glassTex={mats.coolGlass} mats={mats} dest={dest} onInspect={onInspectDestination} />
              )}
              {dest.id === "skills" && (
                <SkillsTechLab
                  mats={mats}
                  dest={dest}
                  activeSkill={activeSkill}
                  onHoverSkill={onHoverSkill}
                  onInspect={onInspectDestination}
                />
              )}
              {dest.id === "projects" && (
                <ProjectsTechPark
                  glassTex={mats.coolGlass}
                  mats={mats}
                  dest={dest}
                  onSelectProjectBuilding={onSelectProjectBuilding}
                />
              )}
              {dest.id === "certifications" && (
                <CertificationsMuseum mats={mats} dest={dest} onInspect={onInspectDestination} />
              )}
              {dest.id === "contact" && (
                <ContactCommunicationTower glassTex={mats.warmGlass} mats={mats} dest={dest} onInspect={onInspectDestination} />
              )}
            </GltfModelSlot>
          </group>
        </group>
      ))}
    </group>
  );
}
