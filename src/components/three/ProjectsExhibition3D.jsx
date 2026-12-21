import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PROJECTS } from "../../constants/portfolioData";
import { createStuccoPbrMaps } from "./driving/drivingTextures";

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

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * Draws an unmistakable project-specific software preview inside the upper 3D screen viewport
 * so every kiosk visually matches its actual project even before external screenshots load.
 */
function drawProjectSpecificPreview(ctx, projectId, accent, vx, vy, vw, vh) {
  const grad = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
  grad.addColorStop(0, "#081229");
  grad.addColorStop(1, "#0f1e42");
  ctx.fillStyle = grad;
  ctx.fillRect(vx, vy, vw, vh);

  // Subtle webcam / UI grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
  ctx.lineWidth = 1;
  for (let gx = vx + 40; gx < vx + vw; gx += 52) {
    ctx.beginPath();
    ctx.moveTo(gx, vy);
    ctx.lineTo(gx, vy + vh);
    ctx.stroke();
  }

  if (projectId === "face-detection") {
    const cx = vx + vw * 0.5;
    const cy = vy + vh * 0.53;
    // Human head & shoulders silhouette
    ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
    ctx.beginPath();
    ctx.arc(cx, cy - 18, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 72, 86, 44, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // OpenCV detection box
    const bx = cx - 78;
    const by = cy - 88;
    const bw = 156;
    const bh = 148;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, by, bw, bh);

    // Detection label pill
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, bx, by - 32, 198, 30, 6);
    ctx.fill();
    ctx.fillStyle = "#030712";
    ctx.font = "800 16px monospace";
    ctx.fillText("FACE LOCKED · 98.4%", bx + 10, by - 16);

    // Facial landmark points (eyes, nose, mouth)
    ctx.fillStyle = "#34d399";
    [
      [cx - 22, cy - 26],
      [cx + 22, cy - 26],
      [cx, cy - 8],
      [cx - 14, cy + 14],
      [cx + 14, cy + 14],
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#34d399";
    ctx.font = "700 17px monospace";
    ctx.fillText("● REC WEBCAM · REAL-TIME OPENCV", vx + 26, vy + 30);
    return;
  }

  if (projectId === "object-detection") {
    const boxes = [
      { x: vx + 70, y: vy + 55, w: 195, h: 165, label: "LAPTOP 97%", col: "#38bdf8" },
      { x: vx + 310, y: vy + 40, w: 150, h: 180, label: "BOTTLE 95%", col: "#f472b6" },
      { x: vx + 505, y: vy + 80, w: 150, h: 138, label: "CUP 93%", col: "#facc15" },
      { x: vx + 695, y: vy + 48, w: 175, h: 170, label: "PHONE 96%", col: "#34d399" },
    ];
    boxes.forEach((b) => {
      ctx.fillStyle = `${b.col}1e`;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 4;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = b.col;
      drawRoundedRect(ctx, b.x, b.y - 28, 138, 26, 6);
      ctx.fill();
      ctx.fillStyle = "#030712";
      ctx.font = "800 15px monospace";
      ctx.fillText(b.label, b.x + 8, b.y - 14);
    });
    ctx.fillStyle = "#f9a8d4";
    ctx.font = "700 16px monospace";
    ctx.fillText("5 CLASSES · ~200 IMAGES/CLASS · LIVE WEBCAM FEED", vx + 24, vy + 244);
    return;
  }

  if (projectId === "exam-management") {
    // ExamHub 3-Role Portal + Analytics + Webcam Proctoring Preview
    ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
    drawRoundedRect(ctx, vx + 24, vy + 22, 265, 212, 16);
    ctx.fill();
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#34d399";
    ctx.font = "800 18px monospace";
    ctx.fillText("EXAMHUB PORTAL", vx + 42, vy + 52);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 16px sans-serif";
    ["• Admin Dashboard", "• Faculty Exam Builder", "• Student Proctored Test", "• JWT + OTP Verified"].forEach(
      (txt, i) => {
        ctx.fillText(txt, vx + 42, vy + 92 + i * 32);
      }
    );

    // Bar chart panel in center
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    drawRoundedRect(ctx, vx + 312, vy + 22, 345, 212, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.stroke();
    [74, 118, 92, 146, 130].forEach((bh, i) => {
      ctx.fillStyle = i % 2 === 0 ? "#10b981" : "#38bdf8";
      drawRoundedRect(ctx, vx + 345 + i * 58, vy + 204 - bh, 36, bh, 6);
      ctx.fill();
    });
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 15px monospace";
    ctx.fillText("LIVE ANALYTICS & AUTO-GRADING", vx + 336, vy + 48);

    // Webcam proctor panel on right
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    drawRoundedRect(ctx, vx + 680, vy + 22, 232, 212, 16);
    ctx.fill();
    ctx.strokeStyle = "#34d399";
    ctx.stroke();
    ctx.fillStyle = "#34d399";
    ctx.font = "700 15px monospace";
    ctx.fillText("● AI PROCTOR ACTIVE", vx + 700, vy + 50);
    ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
    ctx.beginPath();
    ctx.arc(vx + 796, vy + 132, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px sans-serif";
    ctx.fillText("VIOLATIONS: 0", vx + 732, vy + 210);
    return;
  }

  if (projectId === "gaming-website") {
    const gg = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
    gg.addColorStop(0, "#1e1b4b");
    gg.addColorStop(0.55, "#31105c");
    gg.addColorStop(1, "#0f172a");
    ctx.fillStyle = gg;
    ctx.fillRect(vx, vy, vw, vh);

    // Showcase cards for Responsive Gaming Site
    [
      { x: vx + 36, t: "ARENA UI", c: "#a855f7" },
      { x: vx + 332, t: "GAME CARDS", c: "#ec4899" },
      { x: vx + 628, t: "LEADERBOARD", c: "#38bdf8" },
    ].forEach((card, i) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      drawRoundedRect(ctx, card.x, vy + 36, 268, 184, 16);
      ctx.fill();
      ctx.strokeStyle = card.c;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = card.c;
      ctx.font = "800 20px monospace";
      ctx.fillText(card.t, card.x + 24, vy + 82);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 16px sans-serif";
      ctx.fillText(
        i === 0 ? "Tailwind Responsive" : i === 1 ? "Smooth Sections" : "Clean Showcase",
        card.x + 24,
        vy + 134
      );
      ctx.fillStyle = `${card.c}44`;
      drawRoundedRect(ctx, card.x + 24, vy + 162, 130, 32, 16);
      ctx.fill();
    });
    return;
  }

  // Bharat Fix: Waste Management System
  ctx.fillStyle = "rgba(34, 211, 238, 0.12)";
  drawRoundedRect(ctx, vx + 26, vy + 24, 420, 208, 16);
  ctx.fill();
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#22d3ee";
  ctx.font = "800 18px monospace";
  ctx.fillText("BHARAT FIX · CIVIC REPORT MAP", vx + 46, vy + 56);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 16px sans-serif";
  [
    "• Photo + GPS Location Waste Reporting",
    "• Cleaner Job Acceptance & Verification",
    "• Wallet, Points Redemption & AI Chatbot",
  ].forEach((line, i) => ctx.fillText(line, vx + 46, vy + 100 + i * 36));

  // Payment Distribution card
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  drawRoundedRect(ctx, vx + 472, vy + 24, 438, 208, 16);
  ctx.fill();
  ctx.strokeStyle = "#10b981";
  ctx.stroke();
  ctx.fillStyle = "#34d399";
  ctx.font = "800 18px monospace";
  ctx.fillText("AUTOMATED PAYMENT SPLIT", vx + 496, vy + 56);

  // Stacked split bar: 90% / 8% / 2%
  ctx.fillStyle = "#10b981";
  ctx.fillRect(vx + 496, vy + 94, 342, 34);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(vx + 838, vy + 94, 36, 34);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(vx + 874, vy + 94, 14, 34);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 17px monospace";
  ctx.fillText("90% Cleaners · 8% Platform · 2% Rewards", vx + 496, vy + 166);
}

/**
 * Generates a sharp 1024x640 monitor surface displaying that project's own bespoke UI/preview
 * AND asynchronously upgrades the viewport window with the live project screenshot when CORS permits.
 */
function createProjectMonitorTexture(project, idx) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const paintScreen = (screenshotImg = null) => {
    const accent = project.color || "#38bdf8";

    const bg = ctx.createLinearGradient(0, 0, 1024, 640);
    bg.addColorStop(0, "#04091a");
    bg.addColorStop(1, "#091530");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 640);

    // Outer neon border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 16, 16, 992, 608, 28);
    ctx.stroke();

    // Header row
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, 42, 36, 176, 40, 20);
    ctx.fill();
    ctx.fillStyle = "#030712";
    ctx.font = "800 20px monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(project.badge || `PROJECT 0${idx + 1}`, 64, 57);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 19px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      project.liveDemo ? "LIVE DEMO · CLICK TO INSPECT" : "CLICK SCREEN TO INSPECT",
      980,
      57
    );
    ctx.textAlign = "left";

    // Top Project Visual Frame
    const vx = 42;
    const vy = 94;
    const vw = 940;
    const vh = 256;

    ctx.save();
    drawRoundedRect(ctx, vx, vy, vw, vh, 20);
    ctx.clip();

    if (screenshotImg) {
      const scale = Math.max(vw / screenshotImg.width, vh / screenshotImg.height);
      const dw = screenshotImg.width * scale;
      const dh = screenshotImg.height * scale;
      ctx.drawImage(screenshotImg, vx + (vw - dw) / 2, vy + (vh - dh) / 2, dw, dh);
    } else {
      drawProjectSpecificPreview(ctx, project.id, accent, vx, vy, vw, vh);
    }
    ctx.restore();

    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, vx, vy, vw, vh, 20);
    ctx.stroke();

    // Project Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 42px sans-serif";
    const titleLines = wrapLines(ctx, project.title, 940, 1);
    ctx.fillText(titleLines[0] || project.title, 42, 392);

    // Summary line
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 22px sans-serif";
    const descLines = wrapLines(ctx, project.description, 935, 2);
    descLines.forEach((ln, li) => {
      ctx.fillText(ln, 42, 444 + li * 32);
    });

    // Stack Pills
    let tx = 42;
    const ty = 538;
    ctx.font = "700 19px monospace";
    project.technologies.slice(0, 5).forEach((tech) => {
      const label = tech.toUpperCase();
      const tw = ctx.measureText(label).width + 36;
      if (tx + tw < 982) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        drawRoundedRect(ctx, tx, ty, tw, 44, 22);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(label, tx + 18, ty + 23);
        tx += tw + 12;
      }
    });

    tex.needsUpdate = true;
  };

  paintScreen(null);

  const primaryScreenshot = project.images?.[0];
  if (typeof Image !== "undefined" && primaryScreenshot) {
    const img = new Image();
    if (/^https?:\/\//i.test(primaryScreenshot)) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      try {
        paintScreen(img);
      } catch {
        paintScreen(null);
      }
    };
    img.src = primaryScreenshot;
  }

  return tex;
}

function ProjectMiniModel({ projectId, color, themeBlendRef }) {
  const propRef = useRef(null);
  const emissiveMatsRef = useRef([]);
  const lastThemeRef = useRef(-1);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (propRef.current) {
      propRef.current.rotation.y = t * 0.95;
      propRef.current.position.y = 1.24 + Math.sin(t * 2.2) * 0.06;
    }

    const b = themeBlendRef?.current ?? 0;
    if (Math.abs(lastThemeRef.current - b) > 0.0005) {
      lastThemeRef.current = b;
      const intensity = THREE.MathUtils.lerp(0.9, 0.35, b);
      emissiveMatsRef.current.forEach((mat) => {
        if (mat) mat.emissiveIntensity = intensity;
      });
    }
  });

  return (
    <group ref={propRef} position={[0, 1.24, 0.06]}>
      {projectId === "face-detection" && (
        <group>
          <mesh>
            <torusGeometry args={[0.24, 0.032, 12, 32]} />
            <meshStandardMaterial
              ref={(el) => {
                emissiveMatsRef.current[0] = el;
              }}
              color={color}
              emissive={color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.12} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.42, 0.025, 0.04]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </group>
      )}

      {projectId === "object-detection" && (
        <group>
          <mesh>
            <boxGeometry args={[0.44, 0.44, 0.44]} />
            <meshStandardMaterial
              ref={(el) => {
                emissiveMatsRef.current[0] = el;
              }}
              color={color}
              wireframe
              emissive={color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[-0.08, -0.04, 0]}>
            <coneGeometry args={[0.1, 0.2, 12]} />
            <meshStandardMaterial color="#facc15" metalness={0.4} />
          </mesh>
          <mesh position={[0.1, 0.05, 0]}>
            <sphereGeometry args={[0.09, 14, 14]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.4} />
          </mesh>
        </group>
      )}

      {projectId === "exam-management" && (
        <group>
          {[-0.16, 0, 0.16].map((bx, i) => (
            <mesh key={i} position={[bx, -0.08 + i * 0.06, 0]}>
              <boxGeometry args={[0.1, 0.18 + i * 0.12, 0.1]} />
              <meshStandardMaterial
                ref={(el) => {
                  emissiveMatsRef.current[i] = el;
                }}
                color={color}
                emissive={color}
                emissiveIntensity={0.9}
              />
            </mesh>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
            <torusGeometry args={[0.3, 0.02, 10, 28]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
        </group>
      )}

      {projectId === "gaming-website" && (
        <group rotation={[0.25, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.52, 0.24, 0.12]} />
            <meshStandardMaterial color="#1e1b4b" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[-0.16, 0.02, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
            <meshStandardMaterial
              ref={(el) => {
                emissiveMatsRef.current[0] = el;
              }}
              color={color}
              emissive={color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[0.16, 0.03, 0.07]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color="#f472b6" />
          </mesh>
          <mesh position={[0.22, -0.03, 0.07]}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>
      )}

      {projectId === "waste-management" && (
        <group>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            <meshStandardMaterial
              ref={(el) => {
                emissiveMatsRef.current[0] = el;
              }}
              color={color}
              emissive={color}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[0, -0.08, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.12, 0.22, 16]} />
            <meshStandardMaterial color="#0d9488" emissive={color} emissiveIntensity={0.45} />
          </mesh>
          <mesh rotation={[1.2, 0.3, 0]}>
            <torusGeometry args={[0.28, 0.022, 10, 32]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Centered Panoramic 3D Multi-Project Holographic Exhibition Carousel at z = -136
 * displaying all 5 projects simultaneously and responding to direct 3D pointer hover & click.
 */
export function ProjectsExhibition3D({
  themeBlendRef,
  activeProjectIdx = 0,
  hoveredProjectIdx = null,
  inspectOpen = false,
  projectControlRef,
}) {
  const { size } = useThree();
  const stageRootRef = useRef(null);
  const manualYawGroupRef = useRef(null);
  const yawRef = useRef(0);
  const pitchRef = useRef(0.04);
  const zoomRef = useRef(1);
  const coreRef = useRef(null);
  const outerRingRef = useRef(null);
  const carouselAngleRef = useRef(0);
  const cardGroupRefs = useRef([]);

  const daisBaseMatRef = useRef(null);
  const daisTopMatRef = useRef(null);
  const outerRingMatRef = useRef(null);
  const coneMatRef = useRef(null);
  const coreWireMatRef = useRef(null);
  const coreSphereMatRef = useRef(null);
  const kioskShellMatsRef = useRef([]);
  const lastThemeRef = useRef(-1);

  const themePalette = useMemo(
    () => ({
      daisBaseNight: new THREE.Color("#091128"),
      daisBaseDay: new THREE.Color("#f1f5f9"),
      daisTopNight: new THREE.Color("#0f172a"),
      daisTopDay: new THREE.Color("#e2e8f0"),
      coreNight: new THREE.Color("#0f172a"),
      coreDay: new THREE.Color("#ffffff"),
      kioskNight: new THREE.Color("#081024"),
      kioskDay: new THREE.Color("#1e293b"),
    }),
    []
  );

  const screenTextures = useMemo(
    () => PROJECTS.map((p, idx) => createProjectMonitorTexture(p, idx)),
    []
  );
  const stoneMaps = useMemo(() => createStuccoPbrMaps("#e5e2db", 2), []);

  useEffect(() => {
    return () => {
      screenTextures.forEach((t) => t.dispose());
      stoneMaps.map.dispose();
      stoneMaps.bumpMap.dispose();
    };
  }, [screenTextures, stoneMaps]);

  const count = PROJECTS.length;
  const radius = size.width < 640 ? 2.45 : 3.25;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-6.5 * dt);

    const ctrl = projectControlRef?.current || {
      targetYaw: 0,
      targetPitch: 0.04,
      targetZoom: 1,
    };
    yawRef.current = THREE.MathUtils.lerp(yawRef.current, ctrl.targetYaw || 0, damp);
    pitchRef.current = THREE.MathUtils.lerp(pitchRef.current, ctrl.targetPitch ?? 0.04, damp);
    zoomRef.current = THREE.MathUtils.lerp(zoomRef.current, ctrl.targetZoom || 1, damp);

    // Smoothly glide the entire 3D circle exhibition to the left when inspecting a project on the right
    if (stageRootRef.current) {
      const shiftLeft = inspectOpen && size.width >= 960;
      const targetX = shiftLeft ? -3.85 : 0;
      const targetScale = (shiftLeft ? 0.84 : 1) * zoomRef.current;
      const targetRotY = shiftLeft ? 0.22 : 0;

      stageRootRef.current.position.x = THREE.MathUtils.lerp(
        stageRootRef.current.position.x,
        targetX,
        damp
      );
      const nextScale = THREE.MathUtils.lerp(stageRootRef.current.scale.x, targetScale, damp);
      stageRootRef.current.scale.setScalar(nextScale);
      stageRootRef.current.rotation.y = THREE.MathUtils.lerp(
        stageRootRef.current.rotation.y,
        targetRotY,
        damp
      );
      stageRootRef.current.rotation.x = pitchRef.current;
    }

    if (manualYawGroupRef.current) {
      manualYawGroupRef.current.rotation.y = yawRef.current;
    }

    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.55;
      coreRef.current.rotation.x = Math.sin(t * 0.5) * 0.2;
      coreRef.current.position.y = 2.35 + Math.sin(t * 1.4) * 0.08;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y = t * 0.35;
    }

    const targetBase = -(activeProjectIdx / count) * Math.PI * 2;
    let diff = targetBase - carouselAngleRef.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    carouselAngleRef.current += diff * (1 - Math.exp(-5.5 * dt));

    PROJECTS.forEach((_, idx) => {
      const grp = cardGroupRefs.current[idx];
      if (!grp) return;

      const angle = (idx / count) * Math.PI * 2 + carouselAngleRef.current;
      const px = Math.sin(angle) * radius;
      const pz = Math.cos(angle) * radius;

      const frontFactor = (Math.cos(angle) + 1) * 0.5;
      const isHovered = hoveredProjectIdx === idx;
      const py =
        2.05 +
        (1 - frontFactor) * 1.22 +
        (isHovered ? 0.22 : 0) +
        Math.sin(t * 1.3 + idx * 1.1) * 0.06;

      grp.position.set(px, py, pz);
      grp.rotation.y = -Math.sin(angle) * 0.32;

      const isActive = idx === activeProjectIdx;
      const targetScale =
        (isActive ? 1.16 : 0.82 + frontFactor * 0.14) * (isHovered ? 1.07 : 1);
      const s = THREE.MathUtils.lerp(grp.scale.x, targetScale, 1 - Math.exp(-7 * dt));
      grp.scale.setScalar(s);
    });

    const b = themeBlendRef?.current ?? 0;
    if (Math.abs(lastThemeRef.current - b) > 0.0005) {
      lastThemeRef.current = b;
      if (daisBaseMatRef.current) {
        daisBaseMatRef.current.color.lerpColors(
          themePalette.daisBaseNight,
          themePalette.daisBaseDay,
          b
        );
        daisBaseMatRef.current.metalness = THREE.MathUtils.lerp(0.75, 0.2, b);
        daisBaseMatRef.current.roughness = THREE.MathUtils.lerp(0.28, 0.48, b);
      }
      if (daisTopMatRef.current) {
        daisTopMatRef.current.color.lerpColors(
          themePalette.daisTopNight,
          themePalette.daisTopDay,
          b
        );
      }
      if (outerRingMatRef.current) {
        outerRingMatRef.current.opacity = THREE.MathUtils.lerp(0.92, 0.75, b);
      }
      if (coneMatRef.current) {
        coneMatRef.current.opacity = THREE.MathUtils.lerp(0.08, 0.045, b);
      }
      if (coreWireMatRef.current) {
        coreWireMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.9, 0.45, b);
      }
      if (coreSphereMatRef.current) {
        coreSphereMatRef.current.color.lerpColors(themePalette.coreNight, themePalette.coreDay, b);
      }
      kioskShellMatsRef.current.forEach((mat) => {
        if (mat) {
          mat.color.lerpColors(themePalette.kioskNight, themePalette.kioskDay, b);
        }
      });
    }
  });

  const activeColor = PROJECTS[activeProjectIdx]?.color || "#38bdf8";

  return (
    <group ref={stageRootRef} name="project-exhibition-root" position={[0, 0, -136]}>
      <group ref={manualYawGroupRef}>
        {/* Grand Circular Exhibition Platform */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[3.7, 4.05, 0.24, 56]} />
        <meshStandardMaterial
          ref={daisBaseMatRef}
          bumpMap={stoneMaps.bumpMap}
          bumpScale={0.03}
          color="#091128"
          metalness={0.62}
          roughness={0.36}
        />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[2.6, 2.85, 0.1, 56]} />
        <meshStandardMaterial
          ref={daisTopMatRef}
          bumpMap={stoneMaps.bumpMap}
          bumpScale={0.025}
          color="#0f172a"
          metalness={0.42}
          roughness={0.38}
        />
      </mesh>

      {/* Concentric Telemetry Ring */}
      <group ref={outerRingRef} position={[0, 0.36, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.45, 0.04, 12, 72]} />
          <meshBasicMaterial ref={outerRingMatRef} color={activeColor} transparent opacity={0.92} />
        </mesh>
      </group>

      {/* Subtle Upward Volumetric Hologram Cone */}
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[2.9, 1.5, 3.8, 40, 1, true]} />
        <meshBasicMaterial
          ref={coneMatRef}
          color={activeColor}
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Central Project Hub Core */}
      <group ref={coreRef} position={[0, 2.35, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.56, 0]} />
          <meshStandardMaterial
            ref={coreWireMatRef}
            color={activeColor}
            wireframe
            emissive={activeColor}
            emissiveIntensity={0.9}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.28, 20, 20]} />
          <meshStandardMaterial
            ref={coreSphereMatRef}
            color="#0f172a"
            metalness={0.85}
            roughness={0.15}
            emissive={activeColor}
            emissiveIntensity={0.45}
          />
        </mesh>
        <mesh rotation={[1.1, 0.3, 0]}>
          <torusGeometry args={[0.92, 0.024, 10, 48]} />
          <meshBasicMaterial color={activeColor} transparent opacity={0.75} />
        </mesh>
      </group>

      {/* All 5 Clickable 3D Project Kiosks */}
      {PROJECTS.map((project, idx) => {
        const isActive = idx === activeProjectIdx;
        const isHovered = idx === hoveredProjectIdx;
        return (
          <group
            key={project.id}
            userData={{ projectIdx: idx }}
            ref={(el) => {
              cardGroupRefs.current[idx] = el;
            }}
          >
            <mesh userData={{ projectIdx: idx }} castShadow>
              <boxGeometry args={[2.46, 1.56, 0.11]} />
              <meshStandardMaterial
                ref={(el) => {
                  kioskShellMatsRef.current[idx] = el;
                }}
                color="#081024"
                metalness={0.82}
                roughness={0.22}
              />
            </mesh>

            {/* Refined Anodized Kiosk Accent Frame (visible from Front & Back) */}
            <mesh userData={{ projectIdx: idx }} position={[0, 0, 0]}>
              <boxGeometry args={[2.56, 1.66, 0.05]} />
              <meshBasicMaterial
                color={project.color}
                transparent
                opacity={isHovered ? 0.96 : isActive ? 0.8 : 0.36}
              />
            </mesh>

            {/* Front High-DPI Project Screen */}
            <mesh userData={{ projectIdx: idx }} position={[0, 0, 0.065]}>
              <planeGeometry args={[2.34, 1.46]} />
              <meshBasicMaterial map={screenTextures[idx]} />
            </mesh>

            {/* Back High-DPI Project Screen (360° visibility from behind) */}
            <mesh userData={{ projectIdx: idx }} position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[2.34, 1.46]} />
              <meshBasicMaterial map={screenTextures[idx]} />
            </mesh>

            {/* Under-Deck Emitter Bar */}
            <mesh userData={{ projectIdx: idx }} position={[0, -0.9, 0]}>
              <boxGeometry args={[1.95, 0.06, 0.2]} />
              <meshBasicMaterial
                color={project.color}
                transparent
                opacity={isHovered || isActive ? 0.98 : 0.52}
              />
            </mesh>

            <ProjectMiniModel
              projectId={project.id}
              color={project.color}
              themeBlendRef={themeBlendRef}
            />
          </group>
        );
      })}
      </group>
    </group>
  );
}
