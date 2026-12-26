import * as THREE from "three";
import { INTERNSHIPS, PROFILE, PROJECTS, CERTIFICATIONS, EDUCATION } from "./portfolioData";
import { SKILLS, SKILL_CATEGORIES } from "./skills";

export const ROAD_WIDTH = 12.0;

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

// Smooth closed clockwise grand-parkway loop (~997m perimeter) with pinned North Boulevard
export const WORLD_CURVE_POINTS = [
  [-65, -140],
  [-34, -140],
  [-12, -140],
  [35, -140],
  [115, -110],
  [158, -30],
  [148, 65],
  [82, 135],
  [-20, 158],
  [-120, 120],
  [-162, 25],
  [-135, -80],
];

export const START_SPAWN = {
  carStartPos: [-64, 0, -140],
  carArrivalPos: [-12, 0, -140],
  carYaw: Math.PI / 2, // Facing +X along the start boulevard toward Ashis
  visitorPos: [2.5, 0, -135.2],
  visitorLookAt: [-12, 1.1, -140],
};

// Home Residence & Unlockable Smart Garage along North Home Boulevard
export const HOME_GARAGE = {
  roadPoint: [-34, -140],
  drivewayPos: [-34, 0, -153],
  garageParkPos: [-34, 0, -163.5],
  homePos: [-34, 0, -171],
  triggerRadius: 20,
};

// Detailed descriptions for each interactive 3D Skill hologram inside Destination 4
const SKILL_DESCRIPTIONS = {
  Python: "Scripting, OpenCV computer vision pipelines, and dataset processing.",
  JavaScript: "Core language powering interactive web apps, physics loops & APIs.",
  HTML5: "Semantic, accessible markup for responsive modern interfaces.",
  CSS3: "Responsive Grid/Flexbox layouts, animations, and custom theming.",
  "React.js": "Component-driven SPAs with hooks, state orchestration, and virtual DOM.",
  "Tailwind CSS": "Rapid utility-first responsive styling and sleek UI systems.",
  Bootstrap: "Structured responsive grid components and rapid UI prototyping.",
  "Node.js": "Asynchronous JavaScript server runtime powering scalable backends.",
  "Express.js": "RESTful API routing, middleware, JWT auth & security layers.",
  MongoDB: "NoSQL Atlas document database for MERN full-stack platforms.",
  MySQL: "Structured relational schemas, joins, and transactional queries.",
  Git: "Branching, pull workflows, commit hygiene, and collaborative versioning.",
  "Visual Studio Code": "Primary IDE configured with ESLint, debugging & extensions.",
  Postman: "Automated REST endpoint testing, auth headers & payload validation.",
};

export const WORLD_SKILLS = SKILLS.map((skill) => ({
  ...skill,
  desc: SKILL_DESCRIPTIONS[skill.name] || `${skill.group} technology used in real projects.`,
}));

export { SKILL_CATEGORIES };

/**
 * 7 Open-World Portfolio Destinations positioned cleanly along exterior turnout bays.
 */
export const WORLD_DESTINATIONS = [
  {
    id: "about",
    number: "01",
    shortLabel: "About Me",
    title: "ASHIS KUMAR MOHANTY",
    subtitle: "Software Engineer | React Developer | MERN Stack Developer | AI/ML Enthusiast",
    chapterTitle: "DESTINATION 01 · ABOUT ME",
    buildingName: "Ashis Residence & Welcome Pavilion",
    accent: "#38bdf8",
    roadPoint: [108, -112],
    stopPos: [120, 0, -120],
    buildingPos: [144, 0, -136],
    buildingYaw: Math.atan2(120 - 144, -120 - -136),
    triggerRadius: 23,
    colliderRadius: 12,
    summary:
      "Passionate B.Tech Computer Science graduate with hands-on experience in React.js, JavaScript, Tailwind CSS, Python, and AI/ML projects. Skilled in building responsive web applications and intelligent solutions, with a strong interest in learning new technologies and solving real-world problems.",
    highlights: [
      `Location: ${PROFILE.location}`,
      `Languages: ${PROFILE.languages.join(", ")}`,
      "Focus: MERN Stack, Interactive 3D Web & Practical Computer Vision",
    ],
  },
  {
    id: "education",
    number: "02",
    shortLabel: "Education",
    title: "Bachelor of Technology – Computer Science Engineering",
    subtitle: "Gandhi Institute for Technology, Bhubaneswar, Odisha, India.",
    chapterTitle: "DESTINATION 02 · UNIVERSITY CAMPUS",
    buildingName: "GIFT Autonomous University Campus",
    accent: "#f59e0b",
    roadPoint: [158, -28],
    stopPos: [173, 0, -29],
    buildingPos: [204, 0, -32],
    buildingYaw: Math.atan2(173 - 204, -29 - -32),
    triggerRadius: 25,
    colliderRadius: 15,
    education: {
      ...EDUCATION,
      displayInstitution: "Gandhi Institute for Technology, Bhubaneswar, Odisha, India.",
      displayDuration: "2022 – 2026",
      displayCgpa: "CGPA: 8.30",
    },
  },
  {
    id: "internships",
    number: "03",
    shortLabel: "Internships",
    title: "Internship Experience Complex",
    subtitle: "3 Corporate & Research Pavilions",
    chapterTitle: "DESTINATION 03 · INTERNSHIP DISTRICT",
    buildingName: "ASP OL Media · Techzex · CTTC Pavilions",
    accent: "#a855f7",
    roadPoint: [146, 66],
    stopPos: [162, 0, 72],
    buildingPos: [192, 0, 82],
    buildingYaw: Math.atan2(162 - 192, 72 - 82),
    triggerRadius: 26,
    colliderRadius: 15,
    internships: [
      {
        ...INTERNSHIPS[0],
        bullets: [
          "Worked with email marketing tools.",
          "SMTP integration and testing.",
          "BIRD platform.",
          "UNLAYER email template design.",
          "Tested and designed email templates for international clients.",
        ],
      },
      {
        ...INTERNSHIPS[1],
        bullets: [
          "Evaluated educational technology's impact on academic performance.",
          "Analyzed the effect of scientific calculators on undergraduate students' formal reasoning skills.",
          "Delivered data-driven insights for STEM curriculum improvement.",
        ],
      },
      {
        ...INTERNSHIPS[2],
        bullets: [
          "Developed a computer vision model.",
          "Collected and curated a 1,000-image dataset.",
          "Detected and classified five object categories.",
          "Optimized webcam hardware and lighting conditions.",
          "Improved real-time visualization and model accuracy.",
        ],
      },
    ],
  },
  {
    id: "skills",
    number: "04",
    shortLabel: "Tech Skills",
    title: "Futuristic Technology Laboratory",
    subtitle: "Interactive Holographic Stack & Core Tools",
    chapterTitle: "DESTINATION 04 · HOLOGRAPHIC TECH LAB",
    buildingName: "Bio-Luminescent Geodesic Tech Lab",
    accent: "#22d3ee",
    roadPoint: [80, 134],
    stopPos: [92, 0, 148],
    buildingPos: [112, 0, 174],
    buildingYaw: Math.atan2(92 - 112, 148 - 174),
    triggerRadius: 25,
    colliderRadius: 16,
    categories: SKILL_CATEGORIES,
    skills: WORLD_SKILLS,
  },
  {
    id: "projects",
    number: "05",
    shortLabel: "Projects",
    title: "Project Showcase Technology Park",
    subtitle: "5 Dedicated Engineering Buildings & Live Previews",
    chapterTitle: "DESTINATION 05 · PROJECT TECH PARK",
    buildingName: "5-Building AI & MERN Innovation Park",
    accent: "#10b981",
    roadPoint: [-20, 158],
    stopPos: [-23, 0, 174],
    buildingPos: [-28, 0, 206],
    buildingYaw: Math.atan2(-23 - -28, 174 - 206),
    triggerRadius: 28,
    colliderRadius: 17,
    projects: PROJECTS.map((p, idx) => {
      if (idx === 0) {
        return {
          ...p,
          features: [
            "Real-time face detection",
            "Webcam integration",
            "Image dataset collection and processing",
            "Face tracking",
            "Performance improvement under different lighting conditions",
          ],
        };
      }
      if (idx === 1) {
        return {
          ...p,
          features: [
            "Five different object categories",
            "Collected 200 images per object",
            "Dataset preparation and processing",
            "Real-time webcam detection",
            "Improved visualization and lighting conditions",
          ],
        };
      }
      if (idx === 2) {
        return {
          ...p,
          features: [
            "Three role-based dashboards",
            "Webcam-proctored examinations",
            "Automated grading & real-time violation detection",
            "JWT authentication & OTP verification",
            "Question bank & file import options",
            "Interactive analytics & certificate generation",
            "PDF and Excel reports & scheduled result publishing",
            "Customizable examination security settings",
          ],
        };
      }
      if (idx === 3) {
        return {
          ...p,
          features: [
            "Responsive gaming interface",
            "Interactive navigation",
            "Modern UI design",
            "Project and achievement showcase",
          ],
        };
      }
      return {
        ...p,
        features: [
          "Waste reporting with location and photographs",
          "Cleaner job acceptance & verification system",
          "Payment distribution: 90% cleaners · 8% platform · 2% reward points",
          "Wallet management, points redemption & AI chatbot",
          "Admin dashboard analytics, secure auth & MongoDB Atlas integration",
        ],
      };
    }),
  },
  {
    id: "certifications",
    number: "06",
    shortLabel: "Certifications",
    title: "Futuristic Achievement Museum",
    subtitle: "Verified Credentials & Industry Recognitions",
    chapterTitle: "DESTINATION 06 · ACHIEVEMENT MUSEUM",
    buildingName: "Rotunda Hall of Certifications",
    accent: "#818cf8",
    roadPoint: [-120, 118],
    stopPos: [-134, 0, 132],
    buildingPos: [-156, 0, 154],
    buildingYaw: Math.atan2(-134 - -156, 132 - 154),
    triggerRadius: 24,
    colliderRadius: 14,
    certifications: [
      {
        ...CERTIFICATIONS[0],
        category: "NPTEL – IIT Kharagpur",
      },
      {
        ...CERTIFICATIONS[1],
        category: "NPTEL – IIT Kharagpur",
      },
      {
        ...CERTIFICATIONS[2],
        category: "CISCO Networking Academy",
      },
    ],
  },
  {
    id: "contact",
    number: "07",
    shortLabel: "Contact",
    title: "Let's Build Something Amazing Together!",
    subtitle: "Modern Glass Office & Communication Tower",
    chapterTitle: "DESTINATION 07 · CONTACT & FINALE TOWER",
    buildingName: "AKM Horizon Glass Tower",
    accent: "#34d399",
    roadPoint: [-160, 24],
    stopPos: [-176, 0, 24],
    buildingPos: [-204, 0, 24],
    buildingYaw: Math.PI / 2,
    triggerRadius: 25,
    colliderRadius: 15,
    outroQuote: "Every journey starts somewhere. Mine is just getting started.",
    outroThanks: "Thank you for exploring my world!",
    contact: {
      email: PROFILE.email,
      phone: "9938776630",
      phoneDisplay: PROFILE.phone,
      phoneHref: PROFILE.phoneHref,
      linkedin: PROFILE.linkedin,
      github: PROFILE.github,
      whatsappNumber: PROFILE.whatsappNumber,
      portfolioUrl: PROFILE.portfolioUrl,
    },
  },
];

// Build high-resolution closed spline lookup table once
const roadCurve = new THREE.CatmullRomCurve3(
  WORLD_CURVE_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "catmullrom",
  0.45
);

const CURVE_SAMPLE_COUNT = 320;
export const ROAD_SAMPLES = Array.from({ length: CURVE_SAMPLE_COUNT }, (_, i) => {
  const u = i / CURVE_SAMPLE_COUNT;
  const pt = roadCurve.getPointAt(u);
  const tan = roadCurve.getTangentAt(u).normalize();
  return { idx: i, u, x: pt.x, z: pt.z, tx: tan.x, tz: tan.z };
});

export const ROAD_LENGTH_METERS = Math.round(roadCurve.getLength());

export function getRoadCurve() {
  return roadCurve;
}

/**
 * Fast coarse-to-fine shortest horizontal distance from (x, z) to the closed road spline.
 */
export function distanceToRoad(x, z) {
  let coarseIdx = 0;
  let coarseMinSq = Infinity;
  for (let i = 0; i < CURVE_SAMPLE_COUNT; i += 8) {
    const s = ROAD_SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < coarseMinSq) {
      coarseMinSq = d2;
      coarseIdx = i;
    }
  }

  let bestSq = coarseMinSq;
  let bestIdx = coarseIdx;
  for (let offset = -9; offset <= 9; offset++) {
    const idx = (coarseIdx + offset + CURVE_SAMPLE_COUNT) % CURVE_SAMPLE_COUNT;
    const s = ROAD_SAMPLES[idx];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestSq) {
      bestSq = d2;
      bestIdx = idx;
    }
  }
  return { dist: Math.sqrt(bestSq), u: ROAD_SAMPLES[bestIdx].u, idx: bestIdx };
}

const smoothstep = (e0, e1, v) => {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Continuous open-world heightfield:
 * - Perfectly smooth asphalt roadbed & exterior destination plazas (y ≈ 0)
 * - Gentle valley depression inside central lake basin
 * - Rolling green foothills and tall distant alpine perimeter ridges
 */
export function sampleOpenWorldTerrainY(x, z) {
  const { dist: roadDist } = distanceToRoad(x, z);
  const roadFlatten = smoothstep(ROAD_WIDTH * 0.65, ROAD_WIDTH * 1.9, roadDist);

  let plazaFlatten = 1;
  for (let i = 0; i < WORLD_DESTINATIONS.length; i++) {
    const d = WORLD_DESTINATIONS[i];
    const dPlaza = Math.hypot(x - d.buildingPos[0], z - d.buildingPos[2]);
    const dStop = Math.hypot(x - d.stopPos[0], z - d.stopPos[2]);
    const m = Math.min(smoothstep(18, 32, dPlaza), smoothstep(13, 24, dStop));
    if (m < plazaFlatten) plazaFlatten = m;
  }
  const dHome = Math.hypot(x - HOME_GARAGE.homePos[0], z - HOME_GARAGE.homePos[2]);
  const dDriveway = Math.hypot(x - HOME_GARAGE.drivewayPos[0], z - HOME_GARAGE.drivewayPos[2]);
  plazaFlatten = Math.min(plazaFlatten, smoothstep(20, 34, dHome), smoothstep(13, 24, dDriveway));

  const lakeDist = Math.hypot(x + 10, z - 5);
  // Flatten hills smoothly around the lake rim so water surface (-0.82m) meets a clean continuous shoreline
  const lakeFlatMask = smoothstep(38, 64, lakeDist);
  const lakeRim = lakeDist < 54 && lakeDist >= 37.5 ? smoothstep(54, 38, lakeDist) * -0.56 : 0;
  const lakeCarve =
    lakeDist < 37.5 ? -0.56 - smoothstep(37.5, 22, lakeDist) * 2.05 : lakeRim;

  const r = Math.hypot(x, z);
  const outerRidge = r > 215 ? Math.pow((r - 215) / 28, 1.55) * 3.8 : 0;
  const hills =
    Math.sin(x * 0.028) * Math.cos(z * 0.025) * 4.2 +
    Math.sin(x * 0.062 + 1.1) * Math.sin(z * 0.055) * 1.65 +
    outerRidge;

  return hills * roadFlatten * plazaFlatten * lakeFlatMask + lakeCarve * plazaFlatten;
}

/**
 * Unified vehicle ground contact height accounting for the raised 0.048m asphalt/plaza pavement deck
 * with smooth ramp transitions (zero abrupt vertical snap on hill slopes).
 */
export function sampleVehicleGroundY(x, z) {
  const baseY = sampleOpenWorldTerrainY(x, z);
  const deckBlend = smoothstep(-0.18, -0.02, baseY) * (1 - smoothstep(0.08, 0.36, baseY));
  return baseY + 0.048 * deckBlend;
}

function distSqToSegment2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return wx * wx + wz * wz;
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) {
    const dx = px - bx;
    const dz = pz - bz;
    return dx * dx + dz * dz;
  }
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  const dx = px - projX;
  const dz = pz - projZ;
  return dx * dx + dz * dz;
}

function isClearOfPlazas(x, z) {
  for (let i = 0; i < WORLD_DESTINATIONS.length; i++) {
    const d = WORLD_DESTINATIONS[i];
    if (Math.hypot(x - d.buildingPos[0], z - d.buildingPos[2]) < 28) return false;
    if (Math.hypot(x - d.stopPos[0], z - d.stopPos[2]) < 16.5) return false;
    // Keep every turnout apron corridor completely clear of trees & boulders
    if (
      distSqToSegment2D(
        x,
        z,
        d.roadPoint[0],
        d.roadPoint[1],
        d.stopPos[0],
        d.stopPos[2]
      ) <
      9.5 * 9.5
    ) {
      return false;
    }
  }
  // Keep Ashis's Home & Garage driveway corridor completely clear of foliage & boulders
  if (Math.hypot(x - HOME_GARAGE.homePos[0], z - HOME_GARAGE.homePos[2]) < 28) return false;
  if (Math.hypot(x - HOME_GARAGE.drivewayPos[0], z - HOME_GARAGE.drivewayPos[2]) < 16) return false;
  if (
    distSqToSegment2D(
      x,
      z,
      HOME_GARAGE.roadPoint[0],
      HOME_GARAGE.roadPoint[1],
      HOME_GARAGE.garageParkPos[0],
      HOME_GARAGE.garageParkPos[2]
    ) <
    10 * 10
  ) {
    return false;
  }
  return Math.hypot(x + 10, z - 5) > 40;
}

/**
 * Deterministic shared visual placements + physical colliders so trees, rocks, streetlights,
 * signposts, gates, fountains, and multi-building complexes are all 100% solid.
 */
export const PROP_PLACEMENTS = (() => {
  const pines = [];
  const oaks = [];
  const boulders = [];

  for (let i = 0; i < 210; i++) {
    const ang = seeded(i * 5 + 1) * Math.PI * 2;
    const rad = 46 + seeded(i * 5 + 2) * 185;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const { dist } = distanceToRoad(x, z);
    if (dist < ROAD_WIDTH * 1.25 || !isClearOfPlazas(x, z)) continue;

    const y = sampleOpenWorldTerrainY(x, z);
    const scale = 0.85 + seeded(i * 5 + 3) * 0.75;
    const rot = seeded(i * 5 + 4) * Math.PI * 2;
    if (i % 3 === 0) {
      oaks.push({ x, y, z, scale, rot, colliderR: 0.9 * scale });
    } else {
      pines.push({ x, y, z, scale, rot, colliderR: 0.85 * scale });
    }
  }

  for (let i = 0; i < 60; i++) {
    const ang = (i / 60) * Math.PI * 2 + seeded(i * 3) * 0.1;
    const rad = i < 24 ? 38 + seeded(i * 7) * 4 : 46 + seeded(i * 9) * 178;
    const x = (i < 24 ? -10 : 0) + Math.cos(ang) * rad;
    const z = (i < 24 ? 5 : 0) + Math.sin(ang) * rad;
    const { dist } = distanceToRoad(x, z);
    if (dist < ROAD_WIDTH * 0.95) continue;
    if (i >= 24 && !isClearOfPlazas(x, z)) continue;
    const scale = 0.7 + seeded(i * 11) * 1.25;
    boulders.push({
      x,
      y: sampleOpenWorldTerrainY(x, z) - 0.04,
      z,
      scale,
      rot: seeded(i * 13) * Math.PI,
      colliderR: 0.95 * scale,
    });
  }

  const lamps = [];
  const studs = [];
  for (let i = 0; i < CURVE_SAMPLE_COUNT; i += 4) {
    const s = ROAD_SAMPLES[i];
    const sideX = -s.tz;
    const sideZ = s.tx;
    const yaw = Math.atan2(s.tx, s.tz);

    if (i % 8 === 0) {
      const sign = (i / 8) % 2 === 0 ? 1 : -1;
      const offset = (ROAD_WIDTH * 0.5 + 1.55) * sign;
      const lx = s.x + sideX * offset;
      const lz = s.z + sideZ * offset;
      // Avoid placing a highway lamp inside any destination turnout apron or Home driveway
      const onTurnout =
        Math.hypot(lx - HOME_GARAGE.roadPoint[0], lz - HOME_GARAGE.roadPoint[1]) < 14 ||
        WORLD_DESTINATIONS.some(
          (d) => Math.hypot(lx - d.roadPoint[0], lz - d.roadPoint[1]) < 15.5
        );
      if (!onTurnout) {
        lamps.push({
          x: lx,
          y: 0,
          z: lz,
          yaw: yaw + (sign > 0 ? Math.PI : 0),
          colliderR: 0.42,
        });
      }
    }

    const studOffset = ROAD_WIDTH * 0.5 - 0.35;
    studs.push(
      { x: s.x + sideX * studOffset, z: s.z + sideZ * studOffset },
      { x: s.x - sideX * studOffset, z: s.z - sideZ * studOffset }
    );
  }

  return { pines, oaks, boulders, lamps, studs };
})();

function localToWorldXZ(origin, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [origin[0] + lx * c + lz * s, origin[2] - lx * s + lz * c];
}

/**
 * Places each destination signpost cleanly beside its outward plaza flank (never on roads/driveways),
 * facing directly toward the arrival stop ring.
 */
export function getDestinationBannerPose(dest) {
  const dx = dest.buildingPos[0] - dest.stopPos[0];
  const dz = dest.buildingPos[2] - dest.stopPos[2];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const px = -uz;
  const pz = ux;
  const x = dest.stopPos[0] + ux * 8.5 - px * 11.5;
  const z = dest.stopPos[2] + uz * 8.5 - pz * 11.5;
  const yaw = Math.atan2(dest.stopPos[0] - x, dest.stopPos[2] - z);
  return { x, z, yaw };
}

// Accurate multi-part building, pillar, signpost & prop collision circles
const STATIC_COLLIDERS = (() => {
  const list = [];

  WORLD_DESTINATIONS.forEach((d) => {
    const bp = getDestinationBannerPose(d);
    const [sx1, sz1] = localToWorldXZ([bp.x, 0, bp.z], bp.yaw, -2.2, 0);
    const [sx2, sz2] = localToWorldXZ([bp.x, 0, bp.z], bp.yaw, 2.2, 0);
    list.push({ x: sx1, z: sz1, r: 0.65 }, { x: sx2, z: sz2, r: 0.65 });

    if (d.id === "about") {
      [[-4, 0], [0, 0], [4.5, 0.5]].forEach(([lx, lz]) => {
        const [wx, wz] = localToWorldXZ(d.buildingPos, d.buildingYaw, lx, lz);
        list.push({ x: wx, z: wz, r: 7.4 });
      });
    } else if (d.id === "education") {
      // Main academic hall + pillars + gate piers + courtyard fountain
      [[-6, -3], [0, -3], [6, -3]].forEach(([lx, lz]) => {
        const [wx, wz] = localToWorldXZ(d.buildingPos, d.buildingYaw, lx, lz);
        list.push({ x: wx, z: wz, r: 6.2 });
      });
      [-5.5, 5.5].forEach((gx) => {
        const [wx, wz] = localToWorldXZ(d.buildingPos, d.buildingYaw, gx, 11.2);
        list.push({ x: wx, z: wz, r: 1.5 });
      });
      const [fx, fz] = localToWorldXZ(d.buildingPos, d.buildingYaw, 0, 6.2);
      list.push({ x: fx, z: fz, r: 3.1 });
    } else if (d.id === "internships") {
      // 3 Separate buildings in Internship District
      [
        [-9.5, 0, 5.8],
        [0, -1.2, 6.2],
        [9.8, 0.4, 6.0],
      ].forEach(([lx, lz, rad]) => {
        const [wx, wz] = localToWorldXZ(d.buildingPos, d.buildingYaw, lx, lz);
        list.push({ x: wx, z: wz, r: rad });
      });
    } else if (d.id === "projects") {
      // All 5 individual Project showcase pavilions
      [
        [-14, 2],
        [-7, -3],
        [0, -5],
        [7, -3],
        [14, 2],
      ].forEach(([lx, lz]) => {
        const [wx, wz] = localToWorldXZ(d.buildingPos, d.buildingYaw, lx, lz);
        list.push({ x: wx, z: wz, r: 4.5 });
      });
    } else {
      list.push({ x: d.buildingPos[0], z: d.buildingPos[2], r: d.colliderRadius });
    }
  });

  PROP_PLACEMENTS.pines.forEach((p) => list.push({ x: p.x, z: p.z, r: p.colliderR }));
  PROP_PLACEMENTS.oaks.forEach((o) => list.push({ x: o.x, z: o.z, r: o.colliderR }));
  PROP_PLACEMENTS.boulders.forEach((b) => list.push({ x: b.x, z: b.z, r: b.colliderR }));
  PROP_PLACEMENTS.lamps.forEach((l) => list.push({ x: l.x, z: l.z, r: l.colliderR }));

  // Keep cars smoothly clear of active children's play areas & playground structures
  list.push(
    { x: 78, z: -104, r: 6.2 },
    { x: -32, z: -114, r: 6.5 },
    { x: -91, z: 74, r: 5.5 }
  );

  // Home Residence wing + Garage Side Pillars & Rear Wall (Leaves [-38..-30, z:-165..-158] clear when door opens!)
  list.push(
    { x: -46.5, z: -169.5, r: 6.8 },
    { x: -39.8, z: -163.5, r: 1.5 },
    { x: -28.2, z: -163.5, r: 1.5 },
    { x: -34, z: -171.2, r: 4.5 }
  );

  return list;
})();

/**
 * Resolves solid collisions with every building, pillar, tree trunk, boulder, lamp, lakeshore & closed garage door.
 * Returns normalized impact normal (nx, nz) so velocity slides cleanly along walls/objects.
 */
export function resolveWorldCollisions(x, z, entityRadius = 1.95, garageUnlocked = false) {
  let outX = x;
  let outZ = z;
  let collided = false;
  let hitNx = 0;
  let hitNz = 0;

  for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
    const col = STATIC_COLLIDERS[i];
    const minDist = col.r + entityRadius;
    const dx = outX - col.x;
    const dz = outZ - col.z;
    if (Math.abs(dx) >= minDist || Math.abs(dz) >= minDist) continue;
    const d2 = dx * dx + dz * dz;
    if (d2 < minDist * minDist) {
      const dist = Math.sqrt(d2);
      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;
      outX = col.x + nx * minDist;
      outZ = col.z + nz * minDist;
      collided = true;
      hitNx = nx;
      hitNz = nz;
    }
  }

  // Closed Garage Door Gate (blocks car nose cleanly outside z = -159.1 door plane until all 7 keys collected)
  if (!garageUnlocked && Math.abs(outX - HOME_GARAGE.garageParkPos[0]) < 5.6) {
    const frontPad = -159.1 + Math.max(1.15, entityRadius + 0.15);
    const backPad = -159.1 - Math.max(1.15, entityRadius + 0.15);
    if (outZ >= -159.1 && outZ < frontPad) {
      outZ = frontPad;
      hitNx = 0;
      hitNz = 1;
      collided = true;
    } else if (outZ > backPad && outZ < -159.1) {
      outZ = backPad;
      hitNx = 0;
      hitNz = -1;
      collided = true;
    }
  }

  // Valley perimeter ridge wall
  const worldR = Math.hypot(outX, outZ);
  const maxR = 256;
  if (worldR > maxR) {
    const k = maxR / worldR;
    hitNx = -outX / worldR;
    hitNz = -outZ / worldR;
    outX *= k;
    outZ *= k;
    collided = true;
  }

  // Central valley lake water boundary
  const lakeDist = Math.hypot(outX + 10, outZ - 5);
  const minLakeRadius = 35.5;
  if (lakeDist < minLakeRadius) {
    const nx = lakeDist > 0.001 ? (outX + 10) / lakeDist : 1;
    const nz = lakeDist > 0.001 ? (outZ - 5) / lakeDist : 0;
    outX = -10 + nx * minLakeRadius;
    outZ = 5 + nz * minLakeRadius;
    collided = true;
    hitNx = nx;
    hitNz = nz;
  }

  return { x: outX, z: outZ, collided, hitNx, hitNz };
}
