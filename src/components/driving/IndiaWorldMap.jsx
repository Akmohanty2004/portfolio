import { useMemo } from "react";
import { HOME_GARAGE, ROAD_SAMPLES, WORLD_DESTINATIONS } from "../../constants/drivingWorldData";

// Detailed recognizable geographic silhouette of India inside a 220 x 240 SVG viewBox
const INDIA_MAINLAND_PATH =
  "M 76,12 L 87,10 L 96,17 L 106,19 L 111,29 L 104,38 L 97,43 L 104,50 L 113,56 L 122,63 L 138,70 L 146,72 L 154,70 L 158,64 L 164,63 L 169,71 L 179,68 L 191,62 L 200,66 L 204,76 L 195,86 L 188,92 L 186,104 L 179,110 L 174,100 L 168,96 L 163,89 L 158,84 L 151,86 L 148,97 L 144,108 L 138,116 L 126,126 L 114,136 L 105,149 L 99,165 L 98,184 L 93,198 L 87,214 L 82,223 L 77,218 L 71,203 L 64,185 L 58,166 L 54,146 L 51,126 L 45,112 L 32,114 L 22,107 L 18,98 L 28,95 L 26,86 L 34,82 L 42,84 L 51,72 L 58,63 L 64,53 L 68,41 L 66,28 L 72,18 Z";

const SRI_LANKA_PATH =
  "M 96,214 C 101,213 105,219 103,227 C 101,232 95,233 93,228 C 91,223 93,215 96,214 Z";

const ANDAMAN_PATH =
  "M 164,180 L 167,180 L 168,195 L 165,196 Z M 166,204 L 169,204 L 170,213 L 167,214 Z";

// Map world coordinates (X ∈ [-215, 215], Z ∈ [-180, 215]) smoothly inside central mainland India
function worldToIndia(x, z) {
  const normX = (x + 215) / 430;
  const normZ = (z + 180) / 395;
  return {
    mx: 58 + normX * 82, // 58..140 inside India waist & peninsula
    my: 66 + normZ * 92, // 66..158 well inside northern plains down to Deccan
  };
}

/**
 * Interactive India-Map GPS Radar & Expanded World Navigator.
 * Plots the smooth 320-point driving circuit, all 7 turnout spurs, Ashis's Smart Home Garage,
 * real-time heading arrow (car/bike), state gridlines & compass rose inside a crisp India silhouette.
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
        const c = worldToIndia(d.buildingPos[0], d.buildingPos[2]);
        return { id: d.id, a, b, c, dest: d };
      }),
    []
  );

  const homeRoad = worldToIndia(HOME_GARAGE.roadPoint[0], HOME_GARAGE.roadPoint[1]);
  const homePt = worldToIndia(HOME_GARAGE.garageParkPos[0], HOME_GARAGE.garageParkPos[2]);
  const playerPt = worldToIndia(hud.x || 0, hud.z || -140);
  const playerRotDeg = (-hud.yaw * 180) / Math.PI + 180;

  return (
    <svg
      viewBox="0 0 220 240"
      onClick={onExpand}
      className={
        expanded
          ? "mx-auto block w-full max-w-[340px] select-none"
          : "block h-full w-full cursor-pointer select-none"
      }
      role="img"
      aria-label="India GPS World Map"
    >
      <defs>
        <linearGradient id="indiaLandGrad" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#1f4d3b" />
          <stop offset="48%" stopColor="#1a4033" />
          <stop offset="100%" stopColor="#14322a" />
        </linearGradient>
        <linearGradient id="indiaOceanGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071a30" />
          <stop offset="100%" stopColor="#051324" />
        </linearGradient>
        <filter id="indiaCoastGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Deep Ocean Backdrop with Subtle Lat/Long Map Grid */}
      <rect x="0" y="0" width="220" height="240" rx="18" fill="url(#indiaOceanGrad)" />
      {[48, 96, 144, 192].map((gy) => (
        <line
          key={`lat-${gy}`}
          x1="0"
          y1={gy}
          x2="220"
          y2={gy}
          stroke="rgba(56,189,248,0.09)"
          strokeWidth="0.6"
          strokeDasharray="3 4"
        />
      ))}
      {[55, 110, 165].map((gx) => (
        <line
          key={`lon-${gx}`}
          x1={gx}
          y1="0"
          x2={gx}
          y2="240"
          stroke="rgba(56,189,248,0.09)"
          strokeWidth="0.6"
          strokeDasharray="3 4"
        />
      ))}

      {/* Subtle Tricolor Coastal Halo + India Silhouette */}
      <path
        d={INDIA_MAINLAND_PATH}
        fill="url(#indiaLandGrad)"
        stroke="#38bdf8"
        strokeWidth={expanded ? 2.2 : 2.8}
        strokeLinejoin="round"
        filter="url(#indiaCoastGlow)"
      />
      <path
        d={INDIA_MAINLAND_PATH}
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      {/* Subtle Topographic Elevation Bands */}
      <path
        d="M 78,24 Q 108,34 134,74"
        fill="none"
        stroke="rgba(226,232,240,0.22)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path d={SRI_LANKA_PATH} fill="#15322a" stroke="rgba(56,189,248,0.45)" strokeWidth="0.9" />
      <path d={ANDAMAN_PATH} fill="#1c4738" stroke="rgba(56,189,248,0.45)" strokeWidth="0.7" />

      {/* Subtle Geographic Labels */}
      {expanded && (
        <>
          <text x="108" y="34" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontWeight="700" letterSpacing="1.6">
            HIMALAYAS
          </text>
          <text x="26" y="164" textAnchor="middle" fill="rgba(125,211,252,0.5)" fontSize="5.8" fontWeight="700" letterSpacing="0.8">
            ARABIAN
          </text>
          <text x="26" y="171" textAnchor="middle" fill="rgba(125,211,252,0.5)" fontSize="5.8" fontWeight="700" letterSpacing="0.8">
            SEA
          </text>
          <text x="158" y="156" textAnchor="middle" fill="rgba(125,211,252,0.5)" fontSize="5.8" fontWeight="700" letterSpacing="0.8">
            BAY OF
          </text>
          <text x="158" y="163" textAnchor="middle" fill="rgba(125,211,252,0.5)" fontSize="5.8" fontWeight="700" letterSpacing="0.8">
            BENGAL
          </text>
          <text x="98" y="182" textAnchor="middle" fill="rgba(253,224,71,0.45)" fontSize="5.4" fontWeight="700" letterSpacing="1">
            INDIA
          </text>
          {/* Odisha / Home Hint */}
          <text x="159" y="122" fill="rgba(251,191,36,0.65)" fontSize="4.6" fontWeight="700">
            Odisha
          </text>
        </>
      )}

      {/* Highway Turnout Spurs */}
      {spurs.map(({ id, a, b }) => (
        <line
          key={`spur-${id}`}
          x1={a.mx}
          y1={a.my}
          x2={b.mx}
          y2={b.my}
          stroke="rgba(226,232,240,0.65)"
          strokeWidth={expanded ? 2.2 : 2.6}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={homeRoad.mx}
        y1={homeRoad.my}
        x2={homePt.mx}
        y2={homePt.my}
        stroke="rgba(251,191,36,0.78)"
        strokeWidth={expanded ? 2.2 : 2.6}
        strokeLinecap="round"
      />

      {/* Smooth 320-Sample Grand Highway Circuit (Golden Quadrilateral styling!) */}
      <path
        d={roadPathD}
        fill="rgba(15,23,42,0.28)"
        stroke="rgba(15,23,42,0.78)"
        strokeWidth={expanded ? 4.8 : 5.6}
        strokeLinejoin="round"
      />
      <path
        d={roadPathD}
        fill="none"
        stroke="#f59e0b"
        strokeWidth={expanded ? 2.0 : 2.5}
        strokeLinejoin="round"
      />
      <path
        d={roadPathD}
        fill="none"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="0.6"
        strokeDasharray="3 3"
        strokeLinejoin="round"
      />

      {/* Destination Pins */}
      {spurs.map(({ dest, b }) => {
        const hasKey = collectedKeys.includes(dest.id);
        const isNear = nearbyDest?.id === dest.id;
        return (
          <g
            key={dest.id}
            className={
              expanded && !isTransitioning ? "cursor-pointer" : undefined
            }
            onClick={(e) => {
              if (!expanded || isTransitioning) return;
              e.stopPropagation();
              onSelectDestination?.(dest.id);
            }}
          >
            <circle
              cx={b.mx}
              cy={b.my}
              r={isNear ? 6.2 : expanded ? 5.2 : 4.5}
              fill={hasKey ? "#34d399" : dest.accent}
              stroke={hasKey ? "#fbbf24" : "#020617"}
              strokeWidth="1.4"
            />
            {expanded && (
              <text
                x={
                  dest.id === "certifications"
                    ? b.mx - 12
                    : dest.id === "skills"
                      ? b.mx + 12
                      : dest.id === "projects"
                        ? b.mx
                        : b.mx
                }
                y={
                  dest.id === "projects" || dest.id === "certifications"
                    ? b.my + 12
                    : b.my - 7.5
                }
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="5.2"
                fontWeight="800"
                style={{ paintOrder: "stroke", stroke: "#020617", strokeWidth: 1.8 }}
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
          x={homePt.mx - 4.6}
          y={homePt.my - 4.6}
          width="9.2"
          height="9.2"
          rx="2.2"
          fill={garageUnlocked ? "#fbbf24" : "#fb7185"}
          stroke="#020617"
          strokeWidth="1.4"
        />
        {expanded && (
          <text
            x={homePt.mx}
            y={homePt.my - 7}
            textAnchor="middle"
            fill={garageUnlocked ? "#fde68a" : "#fda4af"}
            fontSize="5.5"
            fontWeight="800"
            style={{ paintOrder: "stroke", stroke: "#020617", strokeWidth: 1.8 }}
          >
            HOME
          </text>
        )}
      </g>

      {/* Live Directional Player Arrow */}
      <g transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${playerRotDeg})`}>
        <polygon
          points="0,-7.5 5.2,5.2 0,2.2 -5.2,5.2"
          fill={vehicleType === "bike" ? "#f87171" : "#38bdf8"}
          stroke="#f8fafc"
          strokeWidth="1.35"
        />
      </g>

      {/* Crisp Compass Rose */}
      <g transform="translate(194, 24)">
        <circle cx="0" cy="0" r="11" fill="rgba(2,6,23,0.7)" stroke="rgba(56,189,248,0.45)" strokeWidth="0.9" />
        <polygon points="0,-8 2.4,0 -2.4,0" fill="#ef4444" />
        <polygon points="0,8 2.4,0 -2.4,0" fill="#e2e8f0" />
        <text x="0" y="-12.5" textAnchor="middle" fill="#e2e8f0" fontSize="5.2" fontWeight="800">
          N
        </text>
      </g>
    </svg>
  );
}
