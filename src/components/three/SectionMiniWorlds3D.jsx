import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CERTIFICATIONS, EDUCATION, INTERNSHIPS, PROFILE } from "../../constants/portfolioData";
import { SKILLS } from "../../constants/skills";
import { createStuccoPbrMaps } from "./driving/drivingTextures";
import { createRealisticEarthTexture } from "./realisticAssets";

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createCodeMonitorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 768, 480);
  bg.addColorStop(0, "#050b1f");
  bg.addColorStop(1, "#0d1b3e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 480);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 12, 12, 744, 456, 20);
  ctx.stroke();

  // Top IDE header
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fillRect(24, 24, 720, 48);
  ["#f87171", "#facc15", "#34d399"].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(54 + i * 24, 48, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 18px monospace";
  ctx.fillText("ashis_universe.jsx — MERN + AI/ML", 148, 54);

  const lines = [
    ["const", "#c084fc", " developer = {", "#e2e8f0"],
    ["  name:", "#38bdf8", " 'Ashis Kumar Mohanty',", "#86efac"],
    ["  degree:", "#38bdf8", " 'B.Tech CSE (8.30)',", "#86efac"],
    ["  stack:", "#38bdf8", " ['MERN', 'Tailwind', 'AI/ML'],", "#fde68a"],
    ["  goal:", "#38bdf8", " 'Turning Ideas Into Reality'", "#86efac"],
    ["};", "#e2e8f0", "", ""],
    ["export default", "#c084fc", " buildExtraordinary(developer);", "#38bdf8"],
  ];

  ctx.font = "700 22px monospace";
  lines.forEach(([a, ac, b, bc], idx) => {
    const y = 122 + idx * 46;
    ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
    ctx.fillText(`0${idx + 1}`, 42, y);
    ctx.fillStyle = ac;
    ctx.fillText(a, 92, y);
    const w = ctx.measureText(a).width;
    ctx.fillStyle = bc;
    ctx.fillText(b, 92 + w, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAcademicBannerTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 768, 420);
  bg.addColorStop(0, "#09122c");
  bg.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 420);

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, 14, 14, 740, 392, 24);
  ctx.stroke();

  ctx.fillStyle = "#facc15";
  ctx.font = "800 22px monospace";
  ctx.fillText("BACHELOR OF TECHNOLOGY · CSE", 46, 68);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px sans-serif";
  ctx.fillText("GIFT Autonomous", 46, 132);
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("Bhubaneswar, Odisha · " + EDUCATION.duration, 46, 178);

  ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
  drawRoundedRect(ctx, 46, 224, 290, 126, 20);
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#facc15";
  ctx.font = "900 58px sans-serif";
  ctx.fillText(EDUCATION.cgpa, 74, 296);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 18px monospace";
  ctx.fillText("OVERALL CGPA", 74, 330);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 20px sans-serif";
  EDUCATION.highlights.slice(0, 4).forEach((h, i) => {
    ctx.fillText("✦ " + h, 368, 250 + i * 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEmailScreenTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#08142b";
  ctx.fillRect(0, 0, 512, 360);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 10, 10, 492, 340, 18);
  ctx.stroke();

  ctx.fillStyle = "#38bdf8";
  ctx.font = "800 20px monospace";
  ctx.fillText("ASP OL MEDIA · EMAIL ENGINE", 30, 52);

  ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
  drawRoundedRect(ctx, 30, 78, 452, 74, 12);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 22px sans-serif";
  ctx.fillText("SMTP + BIRD + UNLAYER BUILDER", 48, 122);

  // Visual email template blocks
  ctx.fillStyle = "#0ea5e9";
  drawRoundedRect(ctx, 30, 174, 214, 146, 12);
  ctx.fill();
  ctx.fillStyle = "#1e293b";
  drawRoundedRect(ctx, 266, 174, 216, 146, 12);
  ctx.fill();
  ctx.fillStyle = "#e0f2fe";
  ctx.font = "700 18px sans-serif";
  ctx.fillText("Client Campaigns", 54, 246);
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("Responsive QA", 294, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkillBadgeTexture(skill) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(128, 112, 16, 128, 128, 124);
  grad.addColorStop(0, "#1e293b");
  grad.addColorStop(0.85, "#050b1f");
  grad.addColorStop(1, skill.color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = skill.color;
  ctx.lineWidth = 10;
  ctx.stroke();

  const shortMap = {
    Python: "PY",
    JavaScript: "JS",
    HTML5: "HTML5",
    CSS3: "CSS3",
    "React.js": "REACT",
    "Tailwind CSS": "TW",
    Bootstrap: "BS",
    "Node.js": "NODE",
    "Express.js": "EXP",
    MongoDB: "MONGO",
    MySQL: "SQL",
    Git: "GIT",
    "Visual Studio Code": "VSC",
    Postman: "API",
  };
  const label = shortMap[skill.name] || skill.name.slice(0, 4).toUpperCase();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 116);

  ctx.fillStyle = skill.color;
  ctx.font = "700 20px sans-serif";
  ctx.fillText(skill.name.replace("Visual Studio Code", "VS Code"), 128, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCertificatePlaqueTexture(cert) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 512, 340);
  bg.addColorStop(0, "#081229");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 340);

  ctx.strokeStyle = cert.color;
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 14, 14, 484, 312, 20);
  ctx.stroke();

  ctx.fillStyle = cert.color;
  drawRoundedRect(ctx, 36, 36, 178, 38, 19);
  ctx.fill();
  ctx.fillStyle = "#030712";
  ctx.font = "800 18px monospace";
  ctx.fillText(cert.badge.toUpperCase(), 52, 61);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px sans-serif";
  ctx.fillText(cert.title, 36, 148);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 19px sans-serif";
  ctx.fillText(cert.issuer.slice(0, 40), 36, 206);
  if (cert.issuer.length > 40) {
    ctx.fillText(cert.issuer.slice(40), 36, 236);
  }

  ctx.fillStyle = "#facc15";
  ctx.font = "700 17px monospace";
  ctx.fillText("★ VERIFIED CREDENTIAL", 36, 290);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createResumeHoloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 420, 560);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 420, 118);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "800 17px monospace";
  ctx.fillText("OFFICIAL RESUME PDF", 28, 42);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 26px sans-serif";
  ctx.fillText("Ashis Kumar Mohanty", 28, 84);

  ctx.fillStyle = "#1e293b";
  ctx.font = "700 16px monospace";
  ["B.TECH CSE · CGPA 8.30", "MERN STACK DEVELOPER", "3 TECH INTERNSHIPS", "5 FEATURED PROJECTS", "IIT KGP · CISCO CERTS"].forEach(
    (line, i) => {
      ctx.fillText("▪ " + line, 28, 174 + i * 52);
    }
  );

  ctx.fillStyle = "#0ea5e9";
  drawRoundedRect(ctx, 28, 460, 364, 62, 16);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VIEW / DOWNLOAD CV", 210, 498);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Interactive 3D Mini-Worlds for About, Education, Experience, Skills, Certifications, and Contact.
 * Each section renders an elevated multi-part diorama turntable that users can manually spin by dragging.
 */
export function SectionMiniWorlds3D({
  themeBlendRef,
  worldControlRef,
  hoveredSkillColor,
  activeExpIdx = 0,
  hoveredCertIdx = null,
}) {
  const aboutSpinRef = useRef(null);
  const eduSpinRef = useRef(null);
  const expSpinRef = useRef(null);
  const skillsSpinRef = useRef(null);
  const certsSpinRef = useRef(null);
  const contactSpinRef = useRef(null);

  const aboutOrbitRef = useRef(null);
  const gradCapRef = useRef(null);
  const scannerRingRef = useRef(null);
  const skillsCoreRef = useRef(null);
  const globeRef = useRef(null);
  const portalOuterRef = useRef(null);

  const daisBaseMatsRef = useRef([]);
  const daisTopMatRef = useRef(null);
  const aboutIcoMatRef = useRef(null);
  const skillsConeMatRef = useRef(null);
  const skillsCoreMatRef = useRef(null);
  const certCrystalMatsRef = useRef([]);
  const portalOuterMatRef = useRef(null);
  const portalInnerMatRef = useRef(null);
  const lastThemeBlendRef = useRef(-1);

  const themePalette = useMemo(
    () => ({
      daisBaseNight: new THREE.Color("#091128"),
      daisBaseDay: new THREE.Color("#e2e8f0"),
      daisTopNight: new THREE.Color("#0f172a"),
      daisTopDay: new THREE.Color("#f8fafc"),
      portalOuterNight: new THREE.Color("#38bdf8"),
      portalOuterDay: new THREE.Color("#eab308"),
      portalOuterEmissiveNight: new THREE.Color("#0284c7"),
      portalOuterEmissiveDay: new THREE.Color("#ca8a04"),
      portalInnerNight: new THREE.Color("#a855f7"),
      portalInnerDay: new THREE.Color("#16a34a"),
      portalInnerEmissiveNight: new THREE.Color("#7c3aed"),
      portalInnerEmissiveDay: new THREE.Color("#15803d"),
    }),
    []
  );

  const curYaws = useRef({
    about: 0,
    education: 0,
    experience: 0,
    skills: 0,
    certifications: 0,
    contact: 0,
  });

  const assets = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const portraitTex = loader.load(PROFILE.photo);
    portraitTex.colorSpace = THREE.SRGBColorSpace;
    const stone = createStuccoPbrMaps("#e5e2db", 2);

    return {
      portraitTex,
      stone,
      codeScreenTex: createCodeMonitorTexture(),
      eduBannerTex: createAcademicBannerTexture(),
      emailScreenTex: createEmailScreenTexture(),
      skillBadges: SKILLS.map((sk) => createSkillBadgeTexture(sk)),
      certPlaques: CERTIFICATIONS.map((c) => createCertificatePlaqueTexture(c)),
      resumeTex: createResumeHoloTexture(),
      earthTex: createRealisticEarthTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.portraitTex.dispose();
      assets.stone.map.dispose();
      assets.stone.bumpMap.dispose();
      assets.codeScreenTex.dispose();
      assets.eduBannerTex.dispose();
      assets.emailScreenTex.dispose();
      assets.skillBadges.forEach((t) => t.dispose());
      assets.certPlaques.forEach((t) => t.dispose());
      assets.resumeTex.dispose();
      assets.earthTex.dispose();
    };
  }, [assets]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-6.5 * dt);
    const targets = worldControlRef?.current || {};

    const syncTurntable = (refObj, key, autoIdleSpeed = 0.08) => {
      if (!refObj.current) return;
      const target = targets[key] || 0;
      curYaws.current[key] = THREE.MathUtils.lerp(curYaws.current[key], target, damp);
      refObj.current.rotation.y = curYaws.current[key] + Math.sin(t * 0.45) * autoIdleSpeed;
    };

    syncTurntable(aboutSpinRef, "about", 0.14);
    syncTurntable(eduSpinRef, "education", 0.14);
    syncTurntable(expSpinRef, "experience", 0.12);
    syncTurntable(skillsSpinRef, "skills", 0.1);
    syncTurntable(certsSpinRef, "certifications", 0.12);
    syncTurntable(contactSpinRef, "contact", 0.1);

    if (aboutOrbitRef.current) aboutOrbitRef.current.rotation.y = t * 0.48;
    if (gradCapRef.current) {
      gradCapRef.current.rotation.y = t * 0.45;
      gradCapRef.current.position.y = 3.2 + Math.sin(t * 1.4) * 0.14;
    }
    if (scannerRingRef.current) scannerRingRef.current.rotation.z = t * 0.9;
    if (skillsCoreRef.current) {
      skillsCoreRef.current.rotation.y = t * 0.4;
      skillsCoreRef.current.children.forEach((child, idx) => {
        if (idx > 0) child.rotation.z = t * (0.34 - idx * 0.07);
      });
    }
    if (globeRef.current) globeRef.current.rotation.y = t * 0.3;
    if (portalOuterRef.current) portalOuterRef.current.rotation.z = t * 0.35;

    const b = themeBlendRef?.current ?? 0;
    if (Math.abs(lastThemeBlendRef.current - b) > 0.0005) {
      lastThemeBlendRef.current = b;
      daisBaseMatsRef.current.forEach((mat) => {
        if (mat) {
          mat.color.lerpColors(themePalette.daisBaseNight, themePalette.daisBaseDay, b);
        }
      });
      if (daisTopMatRef.current) {
        daisTopMatRef.current.color.lerpColors(
          themePalette.daisTopNight,
          themePalette.daisTopDay,
          b
        );
      }
      if (aboutIcoMatRef.current) {
        aboutIcoMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.9, 0.35, b);
      }
      if (skillsConeMatRef.current) {
        skillsConeMatRef.current.opacity = THREE.MathUtils.lerp(0.09, 0.05, b);
      }
      if (skillsCoreMatRef.current) {
        skillsCoreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.9, 0.4, b);
      }
      certCrystalMatsRef.current.forEach((mat) => {
        if (mat) {
          mat.emissiveIntensity = THREE.MathUtils.lerp(0.85, 0.35, b);
        }
      });
      if (portalOuterMatRef.current) {
        portalOuterMatRef.current.color.lerpColors(
          themePalette.portalOuterNight,
          themePalette.portalOuterDay,
          b
        );
        portalOuterMatRef.current.emissive.lerpColors(
          themePalette.portalOuterEmissiveNight,
          themePalette.portalOuterEmissiveDay,
          b
        );
        portalOuterMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.95, 0.35, b);
      }
      if (portalInnerMatRef.current) {
        portalInnerMatRef.current.color.lerpColors(
          themePalette.portalInnerNight,
          themePalette.portalInnerDay,
          b
        );
        portalInnerMatRef.current.emissive.lerpColors(
          themePalette.portalInnerEmissiveNight,
          themePalette.portalInnerEmissiveDay,
          b
        );
        portalInnerMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.85, 0.25, b);
      }
    }
  });

  return (
    <>
      {/* ================= 02. ABOUT MINI-WORLD: DEVELOPER STUDIO STAGE (z = -26) ================= */}
      <group name="miniworld-about" position={[-4.35, 0, -26]}>
        <group ref={aboutSpinRef}>
          {/* Stepped Dais */}
          <mesh position={[0, 0.1, 0]} receiveShadow>
            <cylinderGeometry args={[2.55, 2.8, 0.2, 48]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[0] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.35}
              roughness={0.44}
            />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[1.9, 2.1, 0.1, 48]} />
            <meshStandardMaterial
              ref={daisTopMatRef}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.02}
              color="#0f172a"
              metalness={0.42}
              roughness={0.36}
            />
          </mesh>
          <mesh position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.35, 0.03, 12, 64]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>

          {/* 3D Floating Laptop / Code Monitor */}
          <group position={[0, 2.0, 0.1]} rotation={[0.04, 0.2, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2.6, 1.65, 0.1]} />
              <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[2.44, 1.52]} />
              <meshBasicMaterial map={assets.codeScreenTex} />
            </mesh>
            {/* Glowing Angled Keyboard Base */}
            <mesh position={[0, -0.96, 0.56]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[2.55, 0.08, 1.15]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
            </mesh>
          </group>

          {/* Orbiting Polyhedron & Framed Portrait Hologram */}
          <group ref={aboutOrbitRef} position={[0, 2.5, 0]}>
            <mesh position={[1.9, 0.5, 0.3]}>
              <icosahedronGeometry args={[0.48, 0]} />
              <meshStandardMaterial
                ref={aboutIcoMatRef}
                color="#38bdf8"
                wireframe
                emissive="#0284c7"
                emissiveIntensity={0.9}
              />
            </mesh>
            <group position={[-1.75, 0.45, 0.4]} rotation={[0, 0.4, 0]}>
              <mesh>
                <boxGeometry args={[1.02, 1.02, 0.06]} />
                <meshStandardMaterial color="#0f172a" metalness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <planeGeometry args={[0.9, 0.9]} />
                <meshBasicMaterial map={assets.portraitTex} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* ================= 03. EDUCATION MINI-WORLD: CAMPUS OBSERVATORY (z = -52) ================= */}
      <group name="miniworld-education" position={[4.45, 0, -52]}>
        <group ref={eduSpinRef}>
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <cylinderGeometry args={[2.65, 2.95, 0.24, 48]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[1] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.3}
              roughness={0.48}
            />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.5, 0.035, 12, 64]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>

          {/* Engineering Hardcover Book Stack */}
          <group position={[-1.05, 0.42, 0.6]} rotation={[0, 0.35, 0]}>
            {[
              ["#1d4ed8", 0, 0],
              ["#0d9488", 0.24, 0.14],
              ["#7c3aed", 0.48, -0.1],
            ].map(([col, y, rot], idx) => (
              <mesh key={idx} position={[0, y, 0]} rotation={[0, rot, 0]} castShadow>
                <boxGeometry args={[1.25 - idx * 0.08, 0.22, 0.9]} />
                <meshStandardMaterial color={col} roughness={0.45} />
              </mesh>
            ))}
          </group>

          {/* Back Academic Banner Screen (GIFT Autonomous & 8.30 CGPA) */}
          <group position={[0.35, 1.85, -0.65]} rotation={[0, -0.22, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2.9, 1.65, 0.1]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[2.72, 1.5]} />
              <meshBasicMaterial map={assets.eduBannerTex} />
            </mesh>
          </group>

          {/* Floating 3D Graduation Cap & Gold Halo */}
          <group ref={gradCapRef} position={[0.1, 3.2, 0.25]} rotation={[0.16, 0.28, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.65, 0.09, 1.65]} />
              <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <cylinderGeometry args={[0.5, 0.58, 0.42, 24]} />
              <meshStandardMaterial color="#1e293b" roughness={0.35} />
            </mesh>
            <mesh position={[0.7, -0.2, 0.7]}>
              <cylinderGeometry args={[0.04, 0.04, 0.55, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.7} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
              <torusGeometry args={[1.18, 0.025, 10, 48]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>
      </group>

      {/* ================= 04. EXPERIENCE MINI-WORLD: 3 TECH WORKSTATION ISLANDS (z = -78) ================= */}
      <group name="miniworld-experience" position={[-4.35, 0, -78]}>
        <group ref={expSpinRef}>
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <cylinderGeometry args={[3.15, 3.45, 0.24, 52]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[2] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.35}
              roughness={0.44}
            />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.95, 0.035, 12, 64]} />
            <meshBasicMaterial color={INTERNSHIPS[activeExpIdx]?.color || "#38bdf8"} />
          </mesh>

          {/* Island 1: ASP OL MEDIA Email System Display */}
          <group
            position={[-1.45, 1.8, 0.85]}
            rotation={[0, 0.35, 0]}
            scale={activeExpIdx === 0 ? 1.15 : 0.92}
          >
            <mesh castShadow>
              <boxGeometry args={[1.95, 1.38, 0.1]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[1.8, 1.24]} />
              <meshBasicMaterial map={assets.emailScreenTex} />
            </mesh>
          </group>

          {/* Island 2: Techzex Scientific Calculator & Analytics Bars */}
          <group
            position={[0.1, 1.95, -1.2]}
            scale={activeExpIdx === 1 ? 1.18 : 0.94}
          >
            <mesh rotation={[-0.25, 0, 0]} castShadow>
              <boxGeometry args={[1.15, 1.55, 0.16]} />
              <meshStandardMaterial color="#1e1b4b" metalness={0.55} roughness={0.3} />
            </mesh>
            {[-0.45, -0.15, 0.15, 0.45].map((bx, i) => (
              <mesh key={i} position={[bx, 0.95 + i * 0.16, -0.12]}>
                <boxGeometry args={[0.2, 0.35 + i * 0.26, 0.2]} />
                <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={0.55} />
              </mesh>
            ))}
          </group>

          {/* Island 3: CTTC Computer Vision Scanner Dome */}
          <group
            position={[1.5, 1.9, 0.7]}
            rotation={[0, -0.35, 0]}
            scale={activeExpIdx === 2 ? 1.16 : 0.92}
          >
            <mesh ref={scannerRingRef}>
              <torusGeometry args={[0.92, 0.055, 16, 48]} />
              <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.8} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.38, 24, 24]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.12} />
            </mesh>
            <mesh rotation={[0.45, 0.6, 0]}>
              <boxGeometry args={[1.2, 1.2, 1.2]} />
              <meshStandardMaterial color="#34d399" wireframe />
            </mesh>
          </group>
        </group>
      </group>

      {/* ================= 05. SKILLS MINI-WORLD: INTERACTIVE TECH GALAXY (z = -104) ================= */}
      <group name="miniworld-skills" position={[4.55, 0, -104]}>
        <group ref={skillsSpinRef}>
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <cylinderGeometry args={[2.75, 3.05, 0.24, 48]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[3] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.38}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <cylinderGeometry args={[2.35, 1.1, 3.2, 32, 1, true]} />
            <meshBasicMaterial
              ref={skillsConeMatRef}
              color={hoveredSkillColor || "#38bdf8"}
              transparent
              opacity={0.09}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          <group ref={skillsCoreRef} position={[0, 2.85, 0]}>
            <mesh>
              <icosahedronGeometry args={[0.82, 1]} />
              <meshStandardMaterial
                ref={skillsCoreMatRef}
                color={hoveredSkillColor || "#38bdf8"}
                emissive={hoveredSkillColor || "#0284c7"}
                emissiveIntensity={0.9}
                metalness={0.5}
              />
            </mesh>
            {[0, 1].map((rIdx) => (
              <group key={rIdx} rotation={[0.52 * (rIdx === 0 ? 1 : -1), rIdx * 0.72, 0]}>
                <mesh>
                  <torusGeometry args={[2.05 + rIdx * 0.72, 0.028, 12, 64]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
                </mesh>
                {SKILLS.slice(rIdx * 7, rIdx * 7 + 7).map((sk, j) => {
                  const ang = (j / 7) * Math.PI * 2;
                  const rad = 2.05 + rIdx * 0.72;
                  const tex = assets.skillBadges[rIdx * 7 + j];
                  return (
                    <mesh key={sk.name} position={[Math.cos(ang) * rad, Math.sin(ang) * rad, 0]}>
                      <circleGeometry args={[0.36, 24]} />
                      <meshBasicMaterial map={tex} side={THREE.DoubleSide} />
                    </mesh>
                  );
                })}
              </group>
            ))}
          </group>
        </group>
      </group>

      {/* ================= 07. CERTIFICATIONS MINI-WORLD: TROPHY & RESUME HALL (z = -160) ================= */}
      <group name="miniworld-certifications" position={[4.45, 0, -160]}>
        <group ref={certsSpinRef}>
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <cylinderGeometry args={[2.95, 3.25, 0.24, 48]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[4] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.35}
              roughness={0.44}
            />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.75, 0.035, 12, 64]} />
            <meshBasicMaterial color="#10b981" />
          </mesh>

          {/* 3 Framed Certificate Plaques + Floating Crystal Prisms */}
          {CERTIFICATIONS.map((cert, idx) => {
            const ang = ((idx - 1) * Math.PI) / 3.2;
            const px = Math.sin(ang) * 1.95;
            const pz = -Math.cos(ang) * 0.7 + 0.5;
            const isHot = hoveredCertIdx === idx;
            return (
              <group
                key={cert.title}
                position={[px, isHot ? 2.15 : 1.95, pz]}
                rotation={[0, -ang * 0.45, 0]}
                scale={isHot ? 1.12 : 1}
              >
                <mesh castShadow>
                  <boxGeometry args={[1.65, 1.12, 0.08]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.22} />
                </mesh>
                <mesh position={[0, 0, 0.05]}>
                  <planeGeometry args={[1.52, 1.0]} />
                  <meshBasicMaterial map={assets.certPlaques[idx]} />
                </mesh>
                <mesh position={[0, 0.95, 0]}>
                  <octahedronGeometry args={[0.26, 0]} />
                  <meshStandardMaterial
                    ref={(el) => {
                      certCrystalMatsRef.current[idx] = el;
                    }}
                    color={cert.color}
                    emissive={cert.color}
                    emissiveIntensity={0.85}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Floating 3D Official Resume Hologram Card */}
          <group position={[0, 3.35, -0.35]} rotation={[0.08, -0.15, 0]}>
            <mesh>
              <boxGeometry args={[1.15, 1.48, 0.06]} />
              <meshStandardMaterial color="#0284c7" metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <planeGeometry args={[1.05, 1.38]} />
              <meshBasicMaterial map={assets.resumeTex} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ================= 08. CONTACT MINI-WORLD: EARTH & STARGATE PORTAL (z = -186) ================= */}
      <group name="miniworld-contact" position={[-4.35, 0, -186]}>
        <group ref={contactSpinRef}>
          <mesh position={[0, 0.12, 0]} receiveShadow>
            <cylinderGeometry args={[2.85, 3.15, 0.24, 52]} />
            <meshStandardMaterial
              ref={(el) => {
                daisBaseMatsRef.current[5] = el;
              }}
              bumpMap={assets.stone.bumpMap}
              bumpScale={0.03}
              color="#091128"
              metalness={0.35}
              roughness={0.44}
            />
          </mesh>

          <group position={[0, 2.55, 0]}>
            <mesh ref={portalOuterRef}>
              <torusGeometry args={[2.35, 0.1, 16, 72]} />
              <meshStandardMaterial
                ref={portalOuterMatRef}
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.95}
              />
            </mesh>
            <mesh>
              <torusGeometry args={[1.95, 0.055, 16, 72]} />
              <meshStandardMaterial
                ref={portalInnerMatRef}
                color="#a855f7"
                emissive="#7c3aed"
                emissiveIntensity={0.85}
              />
            </mesh>

            {/* Spinning 3D Earth Communication Globe Inside Portal */}
            <mesh ref={globeRef}>
              <sphereGeometry args={[0.92, 36, 36]} />
              <meshStandardMaterial
                map={assets.earthTex}
                roughness={0.65}
                emissive="#0284c7"
                emissiveIntensity={0.22}
              />
            </mesh>

            {/* Orbiting Social Beacon Totems */}
            {[
              [2.25, 0.65, 0.35, "#38bdf8"],
              [-2.2, 0.8, 0.25, "#a855f7"],
              [0.2, 2.45, 0.3, "#10b981"],
            ].map(([bx, by, bz, col], idx) => (
              <mesh key={idx} position={[bx, by, bz]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.8} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </>
  );
}
