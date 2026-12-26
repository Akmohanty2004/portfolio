import { useMemo } from "react";
import { HOME_GARAGE, ROAD_SAMPLES, WORLD_DESTINATIONS } from "../../constants/drivingWorldData";

// High-precision geographic (longitude °E, latitude °N) projection bounds for India
const LON_MIN = 66.2;
const LON_MAX = 99.2;
const LAT_MIN = 5.4;
const LAT_MAX = 38.2;
const MAP_W = 260;
const MAP_H = 280;
const LAT_COS = Math.cos((22.5 * Math.PI) / 180);

function lonLatToSvg(lon, lat) {
  const spanX = (LON_MAX - LON_MIN) * LAT_COS;
  const spanY = LAT_MAX - LAT_MIN;
  const scale = Math.min((MAP_W - 14) / spanX, (MAP_H - 14) / spanY);
  const offX = (MAP_W - spanX * scale) * 0.5;
  const offY = (MAP_H - spanY * scale) * 0.5;
  return [
    offX + (lon - LON_MIN) * LAT_COS * scale,
    offY + (LAT_MAX - lat) * scale,
  ];
}

// Accurate real-world (lon, lat) outline of India (Karakoram -> Arunachal -> Seven Sisters -> Bengal -> Kanyakumari -> Gujarat -> Punjab)
const INDIA_LONLAT = [
  [74.2, 37.05], [75.8, 36.85], [77.1, 35.6], [78.4, 35.4], [79.6, 34.4], [78.8, 33.4],
  [79.1, 32.3], [78.4, 31.6], [79.8, 30.8], [80.9, 30.2], [80.2, 29.0], [81.2, 28.5],
  [82.8, 27.6], [84.9, 27.2], [87.6, 26.5], [88.0, 27.3], [88.6, 28.0], [89.0, 27.1],
  [89.8, 26.7], [91.4, 26.8], [92.2, 27.5], [93.4, 28.6], [94.8, 29.2], [96.1, 29.1],
  [97.35, 28.1], [96.4, 27.1], [95.2, 26.6], [94.5, 25.5], [94.0, 24.1], [93.1, 22.9],
  [92.8, 22.1], [92.2, 23.0], [91.8, 23.6], [91.3, 23.0], [91.6, 24.2], [92.2, 25.1],
  [91.1, 25.2], [89.8, 25.9], [89.4, 26.4], [88.4, 26.2], [88.6, 24.8], [88.9, 23.2],
  [89.1, 21.6], [88.2, 21.6], [87.0, 21.5], [86.8, 20.6], [86.1, 19.8], [84.9, 19.0],
  [83.4, 17.7], [82.3, 16.9], [81.4, 16.3], [80.2, 15.6], [80.1, 14.3], [80.3, 13.0],
  [79.8, 11.4], [79.9, 10.3], [79.1, 9.3], [78.1, 8.6], [77.55, 8.08], [76.9, 8.4],
  [76.2, 9.9], [75.5, 11.6], [74.8, 13.0], [74.1, 14.8], [73.7, 15.7], [73.2, 17.4],
  [72.85, 19.0], [72.65, 20.5], [72.6, 21.6], [72.1, 21.6], [71.1, 20.8], [69.9, 21.6],
  [69.0, 22.3], [70.1, 22.9], [68.9, 22.8], [68.2, 23.7], [69.6, 24.3], [70.9, 24.6],
  [70.1, 25.7], [69.5, 26.9], [70.5, 28.0], [72.5, 28.9], [73.8, 30.2], [74.6, 31.3],
  [74.5, 32.3], [73.7, 33.4], [73.6, 34.6], [72.8, 35.8], [73.4, 36.6],
];

const SRI_LANKA_LONLAT = [
  [80.2, 9.8], [80.9, 9.1], [81.8, 7.6], [81.6, 6.4], [80.6, 5.95], [79.8, 6.9], [79.8, 8.4],
];

const ANDAMAN_LONLAT = [
  [92.8, 13.5], [93.0, 13.2], [92.9, 11.6], [92.7, 11.5], [92.6, 12.6],
];

const NICOBAR_LONLAT = [
  [93.75, 7.9], [93.92, 7.6], [93.85, 6.8], [93.65, 6.9],
];

const LAKSHADWEEP_PTS = [
  [72.6, 10.6], [72.9, 10.1], [72.2, 10.8], [73.0, 8.3],
];

// Subtle neighboring continent backdrop so India sits naturally inside South Asia
const NEIGHBOR_ASIA_PATH = [
  [66.2, 38.2], [99.2, 38.2], [99.2, 15.0], [97.4, 16.5], [94.8, 16.0], [92.3, 21.1],
  [91.4, 22.7], [90.2, 22.2], [89.0, 21.8], [88.9, 23.2], [88.6, 24.8], [88.4, 26.2],
  [87.6, 26.5], [84.9, 27.2], [80.2, 29.0], [74.2, 37.05], [72.8, 35.8], [73.7, 33.4],
  [74.5, 31.3], [70.5, 28.0], [69.5, 26.9], [68.2, 23.7], [66.2, 25.0],
];

function coordsToPathD(list) {
  return (
    list
      .map(([lon, lat], i) => {
        const [x, y] = lonLatToSvg(lon, lat);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}

const INDIA_PATH_D = coordsToPathD(INDIA_LONLAT);
const SRI_LANKA_PATH_D = coordsToPathD(SRI_LANKA_LONLAT);
const ANDAMAN_PATH_D = coordsToPathD(ANDAMAN_LONLAT);
const NICOBAR_PATH_D = coordsToPathD(NICOBAR_LONLAT);
const NEIGHBOR_PATH_D = coordsToPathD(NEIGHBOR_ASIA_PATH);

// Smooth Golden-Quadrilateral-inspired map box inside central India heartland (Nagpur/MP/Odisha/Maharashtra/Telangana)
function worldToIndia(x, z) {
  const lon = 76.2 + ((x + 215) / 430) * 8.4; // 76.2°E .. 84.6°E
  const lat = 24.5 - ((z + 180) / 395) * 7.8; // 24.5°N .. 16.7°N
  const [mx, my] = lonLatToSvg(lon, lat);
  return { mx, my };
}

const seeded = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

// Cached high-resolution satellite topographic raster rendered once to canvas data URL
let cachedSatelliteDataUrl = null;
function getIndiaSatelliteRaster() {
  if (cachedSatelliteDataUrl || typeof document === "undefined") {
    return cachedSatelliteDataUrl;
  }

  const SCALE = 2;
  const W = MAP_W * SCALE;
  const H = MAP_H * SCALE;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  const traceList = (list) => {
    ctx.beginPath();
    list.forEach(([lon, lat], i) => {
      const [x, y] = lonLatToSvg(lon, lat);
      if (i === 0) ctx.moveTo(x * SCALE, y * SCALE);
      else ctx.lineTo(x * SCALE, y * SCALE);
    });
    ctx.closePath();
  };

  // 1. Deep bathymetric Indian Ocean / Arabian Sea / Bay of Bengal
  const sea = ctx.createRadialGradient(W * 0.42, H * 0.65, 20, W * 0.5, H * 0.65, W * 0.72);
  sea.addColorStop(0.0, "#0b355c");
  sea.addColorStop(0.45, "#072544");
  sea.addColorStop(1.0, "#041428");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  // Faint ocean depth trenches & coastal turquoise continental shelf glow
  ctx.save();
  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "rgba(14, 116, 144, 0.35)";
  traceList(INDIA_LONLAT);
  ctx.fill();
  ctx.shadowBlur = 9;
  ctx.strokeStyle = "rgba(103, 232, 249, 0.42)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // 2. Desaturated muted neighboring landmass (Pakistan / Tibet / Myanmar / Bangladesh)
  ctx.save();
  traceList(NEIGHBOR_ASIA_PATH);
  ctx.fillStyle = "#1a2836";
  ctx.fill();
  ctx.restore();

  // 3. Satellite physical terrain relief clipped strictly inside India
  ctx.save();
  traceList(INDIA_LONLAT);
  ctx.clip();

  // Base vegetation gradient (lush emerald plains -> olive Deccan -> dark evergreen south)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0.0, "#d8dee6"); // High snow Karakoram/Ladakh
  baseGrad.addColorStop(0.18, "#6e7b68"); // Himalayan foothills
  baseGrad.addColorStop(0.32, "#2f6b3a"); // Indo-Gangetic fertile green
  baseGrad.addColorStop(0.58, "#56703d"); // Central plateau
  baseGrad.addColorStop(0.84, "#2c6137"); // Southern tropics
  baseGrad.addColorStop(1.0, "#1d512f");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Biome regions: Snow Himalayas, Thar Desert, Western Ghats, Deccan Plateau, Northeast Rainforest
  const paintRegion = (lon, lat, rxDeg, ryDeg, color) => {
    const [cx, cy] = lonLatToSvg(lon, lat);
    const rx = rxDeg * 8 * SCALE;
    const ry = ryDeg * 8 * SCALE;
    ctx.save();
    ctx.translate(cx * SCALE, cy * SCALE);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Himalayas & Karakoram snow peaks
  paintRegion(76.2, 35.4, 3.6, 2.2, "rgba(241, 245, 249, 0.92)");
  paintRegion(79.4, 31.8, 3.8, 1.5, "rgba(226, 232, 240, 0.72)");
  paintRegion(93.8, 28.4, 3.6, 1.3, "rgba(226, 232, 240, 0.76)");
  // Golden Thar Desert (Western Rajasthan)
  paintRegion(71.5, 26.8, 3.2, 2.6, "rgba(196, 158, 98, 0.85)");
  // Rann of Kutch salt flat glint
  paintRegion(69.8, 23.8, 1.4, 0.8, "rgba(228, 224, 212, 0.62)");
  // Fertile Indo-Gangetic Plains
  paintRegion(81.5, 26.2, 6.2, 2.1, "rgba(56, 134, 62, 0.68)");
  // Arid/Earthy Deccan Plateau
  paintRegion(77.5, 17.8, 4.0, 4.2, "rgba(146, 118, 76, 0.56)");
  // Lush Western Ghats ridge
  paintRegion(74.8, 14.5, 1.2, 5.2, "rgba(24, 88, 44, 0.82)");
  // Lush Eastern Ghats / Odisha / Chhattisgarh forests
  paintRegion(83.6, 19.8, 2.6, 2.8, "rgba(32, 98, 52, 0.7)");
  // Dense Northeast rainforest
  paintRegion(93.2, 25.8, 3.6, 2.6, "rgba(26, 98, 54, 0.84)");

  // Subtle topographic hill-shading mottling for genuine satellite texture
  for (let i = 0; i < 420; i++) {
    const px = seeded(i * 7 + 1) * W;
    const py = seeded(i * 7 + 2) * H;
    const rad = 5 + seeded(i * 7 + 3) * 20;
    const light = seeded(i * 11) > 0.52;
    ctx.fillStyle = light ? "rgba(255, 255, 240, 0.05)" : "rgba(10, 20, 14, 0.08)";
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Sri Lanka & Island satellite fills
  [SRI_LANKA_LONLAT, ANDAMAN_LONLAT, NICOBAR_LONLAT].forEach((poly) => {
    traceList(poly);
    ctx.fillStyle = "#2b6840";
    ctx.fill();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  cachedSatelliteDataUrl = c.toDataURL("image/png");
  return cachedSatelliteDataUrl;
}

/**
 * High-Precision Satellite Topographic India GPS Radar & Interactive World Navigator.
 * Uses real geographic (lon, lat) projection, bathymetric ocean shelf, physical terrain relief,
 * Golden Quadrilateral highway styling, live player arrow pulse, and crisp non-overlapping pins.
 */
export function IndiaWorldMap({
  hud,
  nearbyDest,
  collectedKeys = [],
  garageUnlocked = false,
  expanded = false,
  isTransitioning = false,
  vehicleType = "car",
  onExpand,
  onSelectDestination,
  onSelectHome,
}) {
  const rasterUrl = useMemo(() => getIndiaSatelliteRaster(), []);

  const roadPathD = useMemo(() => {
    if (!ROAD_SAMPLES.length) return "";
    return (
      ROAD_SAMPLES.map((s, i) => {
        const { mx, my } = worldToIndia(s.x, s.z);
        return `${i === 0 ? "M" : "L"}${mx.toFixed(1)},${my.toFixed(1)}`;
      }).join(" ") + " Z"
    );
  }, []);

  const spurs = useMemo(
    () =>
      WORLD_DESTINATIONS.map((d) => {
        const a = worldToIndia(d.roadPoint[0], d.roadPoint[1]);
        const b = worldToIndia(d.stopPos[0], d.stopPos[2]);
        return { id: d.id, a, b, dest: d };
      }),
    []
  );

  const homeRoad = worldToIndia(HOME_GARAGE.roadPoint[0], HOME_GARAGE.roadPoint[1]);
  const homePt = worldToIndia(HOME_GARAGE.garageParkPos[0], HOME_GARAGE.garageParkPos[2]);
  const playerPt = worldToIndia(hud.x || 0, hud.z || -140);
  const playerRotDeg = (-hud.yaw * 180) / Math.PI + 180;

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      onClick={onExpand}
      className={
        expanded
          ? "mx-auto block w-full max-w-[360px] rounded-2xl select-none"
          : "block h-full w-full cursor-pointer rounded-xl select-none"
      }
      role="img"
      aria-label="Satellite Topographic India GPS Map"
    >
      {/* Pre-rendered crisp satellite relief & bathymetric ocean raster */}
      {rasterUrl && (
        <image href={rasterUrl} x="0" y="0" width={MAP_W} height={MAP_H} preserveAspectRatio="xMidYMid slice" />
      )}

      {/* Subtle latitude / longitude graticule lines */}
      {[10, 15, 20, 25, 30, 35].map((lat) => {
        const [, y] = lonLatToSvg(70, lat);
        return (
          <line
            key={`lat-${lat}`}
            x1="0"
            y1={y}
            x2={MAP_W}
            y2={y}
            stroke="rgba(186,230,253,0.11)"
            strokeWidth="0.6"
            strokeDasharray="3 4"
          />
        );
      })}
      {[70, 75, 80, 85, 90, 95].map((lon) => {
        const [x] = lonLatToSvg(lon, 20);
        return (
          <line
            key={`lon-${lon}`}
            x1={x}
            y1="0"
            x2={x}
            y2={MAP_H}
            stroke="rgba(186,230,253,0.11)"
            strokeWidth="0.6"
            strokeDasharray="3 4"
          />
        );
      })}

      {/* Crisp India International & Coastal Outline */}
      <path d={NEIGHBOR_PATH_D} fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="0.8" />
      <path
        d={INDIA_PATH_D}
        fill="none"
        stroke="rgba(224,242,254,0.88)"
        strokeWidth={expanded ? 1.4 : 2.1}
        strokeLinejoin="round"
      />
      <path d={SRI_LANKA_PATH_D} fill="none" stroke="rgba(224,242,254,0.65)" strokeWidth="0.9" />
      <path d={ANDAMAN_PATH_D} fill="none" stroke="rgba(224,242,254,0.6)" strokeWidth="0.7" />
      <path d={NICOBAR_PATH_D} fill="none" stroke="rgba(224,242,254,0.6)" strokeWidth="0.7" />
      {LAKSHADWEEP_PTS.map(([lon, lat], i) => {
        const [lx, ly] = lonLatToSvg(lon, lat);
        return <circle key={i} cx={lx} cy={ly} r="0.9" fill="#5eead4" opacity="0.7" />;
      })}

      {/* Geographic Labels (expanded interactive view) */}
      {expanded && (
        <g style={{ pointerEvents: "none" }}>
          <text x="108" y="42" textAnchor="middle" fill="rgba(241,245,249,0.7)" fontSize="6.4" fontWeight="700" letterSpacing="2">
            HIMALAYAS
          </text>
          <text x="48" y="138" textAnchor="middle" fill="rgba(254,243,199,0.45)" fontSize="5.2" fontWeight="700" letterSpacing="0.8">
            THAR
          </text>
          <text x="36" y="198" textAnchor="middle" fill="rgba(186,230,253,0.62)" fontSize="6.2" fontWeight="700" letterSpacing="1">
            ARABIAN
          </text>
          <text x="36" y="206" textAnchor="middle" fill="rgba(186,230,253,0.62)" fontSize="6.2" fontWeight="700" letterSpacing="1">
            SEA
          </text>
          <text x="186" y="190" textAnchor="middle" fill="rgba(186,230,253,0.62)" fontSize="6.2" fontWeight="700" letterSpacing="1">
            BAY OF
          </text>
          <text x="186" y="198" textAnchor="middle" fill="rgba(186,230,253,0.62)" fontSize="6.2" fontWeight="700" letterSpacing="1">
            BENGAL
          </text>
          <text x="108" y="232" textAnchor="middle" fill="rgba(253,224,71,0.58)" fontSize="6" fontWeight="800" letterSpacing="1.8">
            INDIA
          </text>
          <text x="172" y="150" fill="rgba(251,191,36,0.85)" fontSize="5.2" fontWeight="700">
            Odisha
          </text>
        </g>
      )}

      {/* Turnout Highway Spurs */}
      {spurs.map(({ id, a, b }) => (
        <line
          key={`spur-${id}`}
          x1={a.mx}
          y1={a.my}
          x2={b.mx}
          y2={b.my}
          stroke="rgba(248,250,252,0.75)"
          strokeWidth={expanded ? 2.1 : 2.6}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={homeRoad.mx}
        y1={homeRoad.my}
        x2={homePt.mx}
        y2={homePt.my}
        stroke="#fbbf24"
        strokeWidth={expanded ? 2.2 : 2.8}
        strokeLinecap="round"
      />

      {/* Smooth 320-Sample Grand Highway Circuit (NH / Golden Quadrilateral style!) */}
      <path
        d={roadPathD}
        fill="rgba(15,23,42,0.22)"
        stroke="#0f172a"
        strokeWidth={expanded ? 4.8 : 6.0}
        strokeLinejoin="round"
      />
      <path
        d={roadPathD}
        fill="none"
        stroke="#f59e0b"
        strokeWidth={expanded ? 2.2 : 3.0}
        strokeLinejoin="round"
      />
      <path
        d={roadPathD}
        fill="none"
        stroke="rgba(255,255,255,0.72)"
        strokeWidth="0.6"
        strokeDasharray="2.5 2.5"
        strokeLinejoin="round"
      />

      {/* Destination Pins */}
      {spurs.map(({ dest, b }) => {
        const hasKey = collectedKeys.includes(dest.id);
        const isNear = nearbyDest?.id === dest.id;
        const labelOffset = {
          about: [14, -8],
          education: [22, 1],
          internships: [22, 6],
          skills: [18, 12],
          projects: [0, 18],
          certifications: [-19, 12],
          contact: [-20, -4],
        }[dest.id] || [0, -8];
        return (
          <g
            key={dest.id}
            className={expanded && !isTransitioning ? "cursor-pointer" : undefined}
            onClick={(e) => {
              if (!expanded || isTransitioning) return;
              e.stopPropagation();
              onSelectDestination?.(dest.id);
            }}
          >
            <circle
              cx={b.mx}
              cy={b.my}
              r={isNear ? 6.4 : expanded ? 4.8 : 4.8}
              fill={hasKey ? "#34d399" : dest.accent}
              stroke="#020617"
              strokeWidth="1.4"
            />
            {expanded && (
              <text
                x={b.mx + labelOffset[0]}
                y={b.my + labelOffset[1]}
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="5.6"
                fontWeight="800"
                style={{ paintOrder: "stroke", stroke: "#020617", strokeWidth: 2.2 }}
              >
                {dest.number}·{dest.shortLabel}
              </text>
            )}
          </g>
        );
      })}

      {/* Smart Home Garage Pin */}
      <g
        className={expanded && !isTransitioning ? "cursor-pointer" : undefined}
        onClick={(e) => {
          if (!expanded || isTransitioning) return;
          e.stopPropagation();
          onSelectHome?.();
        }}
      >
        <rect
          x={homePt.mx - 4.4}
          y={homePt.my - 4.4}
          width="8.8"
          height="8.8"
          rx="2"
          fill={garageUnlocked ? "#fbbf24" : "#fb7185"}
          stroke="#020617"
          strokeWidth="1.4"
        />
        {expanded && (
          <text
            x={homePt.mx}
            y={homePt.my - 7.5}
            textAnchor="middle"
            fill={garageUnlocked ? "#fde68a" : "#fda4af"}
            fontSize="5.6"
            fontWeight="800"
            style={{ paintOrder: "stroke", stroke: "#020617", strokeWidth: 2.2 }}
          >
            HOME
          </text>
        )}
      </g>

      {/* Live Player Pulse Halo & Directional Arrow */}
      <circle
        cx={playerPt.mx}
        cy={playerPt.my}
        r="9"
        fill={vehicleType === "bike" ? "rgba(248,113,113,0.28)" : "rgba(56,189,248,0.28)"}
      />
      <g transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${playerRotDeg})`}>
        <polygon
          points="0,-7.5 5.2,5.2 0,2.2 -5.2,5.2"
          fill={vehicleType === "bike" ? "#ef4444" : "#38bdf8"}
          stroke="#ffffff"
          strokeWidth="1.35"
        />
      </g>

      {/* Compass Rose */}
      <g transform="translate(232, 26)">
        <circle cx="0" cy="0" r="12" fill="rgba(2,6,23,0.78)" stroke="rgba(186,230,253,0.55)" strokeWidth="0.9" />
        <polygon points="0,-8.5 2.5,0 -2.5,0" fill="#ef4444" />
        <polygon points="0,8.5 2.5,0 -2.5,0" fill="#f1f5f9" />
        <text x="0" y="-13.5" textAnchor="middle" fill="#f8fafc" fontSize="5.6" fontWeight="800">
          N
        </text>
      </g>

      {/* Crisp Distance Scale Bar (Expanded View) */}
      {expanded && (
        <g transform="translate(18, 256)" style={{ pointerEvents: "none" }}>
          <line x1="0" y1="6" x2="36" y2="6" stroke="#e2e8f0" strokeWidth="1.5" />
          <line x1="0" y1="3" x2="0" y2="9" stroke="#e2e8f0" strokeWidth="1.2" />
          <line x1="36" y1="3" x2="36" y2="9" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="18" y="0" textAnchor="middle" fill="#e2e8f0" fontSize="5.2" fontWeight="700">
            500 km
          </text>
        </g>
      )}
    </svg>
  );
}
