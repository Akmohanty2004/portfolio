import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  Camera,
  Car,
  Check,
  CloudRain,
  Compass,
  Footprints,
  Home,
  KeyRound,
  Lock,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Square,
  SunMedium,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { HOME_GARAGE, WORLD_CURVE_POINTS, WORLD_DESTINATIONS } from "../../constants/drivingWorldData";
import { SvgIcon } from "../ui/SvgIcon";

const MINIMAP_SIZE = 120;
const MAP_WORLD_RADIUS = 235;

function worldToMap(x, z) {
  const half = MINIMAP_SIZE / 2;
  const scale = (half - 13) / MAP_WORLD_RADIUS;
  return {
    mx: half + x * scale,
    my: half + z * scale,
  };
}

const SEASON_DISPLAY = {
  spring: "Sunny Spring",
  summer: "Golden Summer",
  rain: "Monsoon Rain",
  winter: "Winter Snow",
};

/**
 * Clean, responsive open-world HUD with Seasonal Weather cycle, Auto-Tour toggle,
 * Radar Mini-Map, Speedometer, and Touch Pad.
 */
export function DrivingHud({
  experiencePhase,
  hud,
  cameraView,
  nearbyDest,
  sidePanelDismissed,
  activeSkill,
  paused,
  muted,
  seasonMode,
  graphicsQuality,
  showTouchControls,
  autoTourActive,
  autoTourTargetIdx,
  collectedKeys = [],
  garageUnlocked = false,
  nearHomeGarage = false,
  onBackToPortfolio,
  onTogglePause,
  onToggleMute,
  onCycleCamera,
  onToggleExitEnter,
  onCycleSeasonMode,
  onChangeGraphics,
  onToggleTouchControls,
  onToggleAutoTour,
  onOpenDestination,
  onTeleportDestination,
  onTeleportHome,
  onParkInGarage,
  onResetCar,
  onTouchKey,
}) {
  const [mapExpanded, setMapExpanded] = useState(false);

  const roadPolygonPoints = useMemo(
    () =>
      WORLD_CURVE_POINTS.map(([x, z]) => {
        const { mx, my } = worldToMap(x, z);
        return `${mx.toFixed(1)},${my.toFixed(1)}`;
      }).join(" "),
    []
  );

  const playerPt = worldToMap(hud.x || 0, hud.z || -140);
  const homePt = worldToMap(HOME_GARAGE.garageParkPos[0], HOME_GARAGE.garageParkPos[2]);
  const lakePt = worldToMap(-10, 5);
  const lakeRadiusPx = (37 * (MINIMAP_SIZE / 2 - 13)) / MAP_WORLD_RADIUS;
  const rpmPct = Math.min(100, Math.round((hud.kmh / 136) * 100));
  const missingDests = WORLD_DESTINATIONS.filter((d) => !collectedKeys.includes(d.id));

  const activeSeasonKey = hud.activeSeason || "spring";
  const seasonLabel =
    seasonMode === "auto"
      ? SEASON_DISPLAY[activeSeasonKey] || "Auto Seasons"
      : SEASON_DISPLAY[seasonMode] || "Sunny Spring";

  const SeasonIcon =
    activeSeasonKey === "rain"
      ? CloudRain
      : activeSeasonKey === "winter"
        ? Snowflake
        : SunMedium;

  const bindHold = (key) => ({
    onPointerDown: (e) => {
      e.stopPropagation();
      e.preventDefault();
      onTouchKey(key, true);
    },
    onPointerUp: (e) => {
      e.stopPropagation();
      onTouchKey(key, false);
    },
    onPointerLeave: () => onTouchKey(key, false),
    onPointerCancel: () => onTouchKey(key, false),
  });

  const isExploring = experiencePhase === "driving" || experiencePhase === "on_foot";
  const isTransitioning = experiencePhase === "reboarding" || experiencePhase === "exiting";
  const showTopNav = isExploring || isTransitioning;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] select-none sm:p-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* ==================== TOP DOCK & SEASON WEATHER PILL ==================== */}
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <div className="flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="pointer-events-auto flex min-w-0 items-center gap-1 sm:gap-2">
            <button
              onClick={onBackToPortfolio}
              aria-label="Back to Portfolio"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-md transition hover:border-sky-300 hover:bg-slate-900 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Back to Portfolio</span>
            </button>

            <button
              onClick={onToggleAutoTour}
              disabled={isTransitioning}
              title={autoTourActive ? "Stop Autonomous Tour" : "Auto-Drive All 7 Chapters"}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs ${
                autoTourActive
                  ? "bg-gradient-to-r from-amber-500 to-rose-500 text-white"
                  : "border border-emerald-400/45 bg-emerald-500/20 text-emerald-200 backdrop-blur-md hover:bg-emerald-500/35"
              }`}
            >
              {autoTourActive ? <Square size={12} /> : <Bot size={14} />}
              <span className="sm:hidden">
                {autoTourActive
                  ? autoTourTargetIdx >= WORLD_DESTINATIONS.length
                    ? "Home"
                    : `Stop ${autoTourTargetIdx + 1}/7`
                  : "Auto"}
              </span>
              <span className="hidden sm:inline">
                {autoTourActive
                  ? autoTourTargetIdx >= WORLD_DESTINATIONS.length
                    ? "Driving Home 🏠"
                    : `Stop Auto (${autoTourTargetIdx + 1}/7)`
                  : "Auto Journey"}
              </span>
            </button>

            {showTopNav && (
              <button
                onClick={onTeleportHome}
                disabled={isTransitioning}
                title={
                  garageUnlocked
                    ? "7/7 Keys Unlocked! Jump to Home Garage"
                    : `Collect all 7 Keys (${collectedKeys.length}/7) to unlock Home Garage`
                }
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-1.5 text-[10px] font-extrabold shadow-lg backdrop-blur-md transition disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 sm:py-2 sm:text-xs ${
                  garageUnlocked
                    ? "border-amber-300/70 bg-amber-400 text-slate-950 hover:brightness-110"
                    : "border-amber-400/40 bg-slate-950/85 text-amber-300 hover:border-amber-300"
                }`}
              >
                <KeyRound size={12} />
                <span>{collectedKeys.length}/7</span>
                <Home size={12} className="hidden sm:inline" />
              </button>
            )}
          </div>

          {showTopNav && (
            <div className="pointer-events-auto hidden items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 p-1 backdrop-blur-xl xl:flex">
              {WORLD_DESTINATIONS.map((dest) => {
                const isNear = nearbyDest?.id === dest.id;
                const hasKey = collectedKeys.includes(dest.id);
                return (
                  <button
                    key={dest.id}
                    onClick={() => onTeleportDestination(dest.id)}
                    disabled={isTransitioning}
                    title={`Drive / Jump to ${dest.number} · ${dest.shortLabel}${hasKey ? " (Key Collected)" : " (Key Missing)"}`}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      isNear
                        ? "bg-sky-500 text-slate-950 shadow"
                        : hasKey
                          ? "bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                          : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <span>
                      {dest.number} · {dest.shortLabel}
                    </span>
                    {hasKey && <Check size={11} className={isNear ? "text-slate-950" : "text-emerald-400"} />}
                  </button>
                );
              })}
              <button
                onClick={onTeleportHome}
                disabled={isTransitioning}
                title="Jump to Ashis's Smart Home Garage"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  nearHomeGarage
                    ? "bg-amber-400 text-slate-950 shadow"
                    : garageUnlocked
                      ? "bg-amber-400/20 text-amber-200 hover:bg-amber-400/30"
                      : "text-slate-300 hover:bg-white/10"
                }`}
              >
                <Home size={11} />
                <span>Home</span>
              </button>
            </div>
          )}

          {/* Right Season Weather Cycle, Sound & Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              onClick={onCycleSeasonMode}
              title="Cycle Season & Weather (Auto / Spring / Summer / Rain / Winter)"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 backdrop-blur-md transition hover:border-amber-300 sm:px-3 sm:py-2 sm:text-xs"
            >
              <SeasonIcon size={14} className={activeSeasonKey === "rain" ? "text-sky-300" : activeSeasonKey === "winter" ? "text-cyan-200" : "text-amber-300"} />
              <span className="hidden md:inline">{seasonLabel}</span>
            </button>

            <button
              onClick={onToggleMute}
              aria-label={muted ? "Unmute Audio" : "Mute Audio"}
              className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-950/80 p-1.5 text-white backdrop-blur-md transition hover:border-sky-300 sm:p-2"
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              onClick={onTogglePause}
              aria-label="Pause & Graphics Settings"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md transition hover:border-sky-300 sm:px-3 sm:py-2 sm:text-xs"
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
              <span className="hidden sm:inline">{paused ? "Resume" : "Menu"}</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Scrollable Chapter Pills Row */}
        {showTopNav && (
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 xl:hidden">
            {WORLD_DESTINATIONS.map((dest) => {
              const isNear = nearbyDest?.id === dest.id;
              const hasKey = collectedKeys.includes(dest.id);
              return (
                <button
                  key={dest.id}
                  onClick={() => onTeleportDestination(dest.id)}
                  disabled={isTransitioning}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur-md transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isNear
                      ? "bg-sky-500 text-slate-950 shadow"
                      : hasKey
                        ? "border border-emerald-400/45 bg-emerald-950/75 text-emerald-200"
                        : "border border-white/15 bg-slate-950/75 text-slate-200"
                  }`}
                >
                  <span>
                    {dest.number}·{dest.shortLabel}
                  </span>
                  {hasKey && <Check size={10} className={isNear ? "text-slate-950" : "text-emerald-300"} />}
                </button>
              );
            })}
            <button
              onClick={onTeleportHome}
              disabled={isTransitioning}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur-md transition disabled:cursor-not-allowed disabled:opacity-50 ${
                nearHomeGarage
                  ? "bg-amber-400 text-slate-950 shadow"
                  : "border border-amber-400/35 bg-slate-950/80 text-amber-200"
              }`}
            >
              <Home size={10} />
              <span>Home</span>
            </button>
          </div>
        )}

        {/* Home Garage Key Lock / Park Prompt + Side Card Toggle + Active Skill Pill */}
        <div className="flex flex-col items-start gap-2 pt-0.5 sm:items-center">
          {nearHomeGarage && !garageUnlocked && isExploring && !paused && (
            <div className="pointer-events-auto mx-auto w-full max-w-xl rounded-2xl border border-rose-400/55 bg-slate-950/92 px-4 py-3 text-center shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-center gap-2 font-display text-xs font-extrabold text-rose-300 sm:text-sm">
                <Lock size={15} />
                <span>
                  Home Garage Locked ({collectedKeys.length}/7 Keys) — Visit Every Section First!
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-200">
                Collect the Golden Key at every unvisited section below (or click any chip to drive/jump there):
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                {missingDests.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onTeleportDestination(d.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                  >
                    <KeyRound size={10} />
                    <span>
                      {d.number} · {d.shortLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {nearHomeGarage && garageUnlocked && isExploring && !paused && !autoTourActive && (
            <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-emerald-400/60 bg-slate-950/92 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-2 font-display text-xs font-extrabold text-emerald-300 sm:text-sm">
                <Unlock size={15} />
                <span>7/7 Keys Unlocked! Garage Door Open — Ready to Park Home</span>
              </div>
              <button
                onClick={onParkInGarage}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                <Home size={13} />
                <span>Park Car in Garage</span>
              </button>
            </div>
          )}

          {!nearHomeGarage && garageUnlocked && isExploring && !paused && !autoTourActive && !activeSkill && (
            <button
              onClick={onTeleportHome}
              className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/50 bg-slate-950/88 px-3.5 py-1.5 text-xs font-extrabold text-emerald-300 shadow-lg backdrop-blur-md transition hover:bg-emerald-500/20"
            >
              <Home size={13} />
              <span>7/7 Keys Collected — Drive Home &amp; Park Inside Garage!</span>
            </button>
          )}

          {nearbyDest && sidePanelDismissed && isExploring && (
            <button
              onClick={() => onOpenDestination(nearbyDest)}
              className="pointer-events-auto cursor-pointer rounded-full border border-sky-400/45 bg-slate-950/85 px-4 py-1.5 text-xs font-extrabold text-sky-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
            >
              Show {nearbyDest.shortLabel} Card (F)
            </button>
          )}

          {activeSkill && isExploring && (
            <div className="flex max-w-sm items-center gap-2.5 rounded-2xl border border-cyan-400/45 bg-slate-950/88 px-3.5 py-2 shadow-2xl backdrop-blur-xl">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1.5">
                <SvgIcon svg={activeSkill.svg} size={22} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display truncate text-xs font-extrabold text-white sm:text-sm">
                    {activeSkill.name}
                  </span>
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-300">
                    {activeSkill.group}
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-300 sm:whitespace-normal">{activeSkill.desc}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== BOTTOM HUD: Responsive Mobile Game Deck & Desktop HUD ==================== */}
      {isExploring && !paused && (
        <div className="flex flex-col gap-2">
          {/* ---------- COMPACT MOBILE (< 640px) TWO-THUMB GAME CONTROL DECK ---------- */}
          <div className="flex items-end justify-between gap-2 sm:hidden">
            {/* Left Thumb Column: Compact Radar Map + Left/Right Steering */}
            <div className="pointer-events-auto flex flex-col items-start gap-2">
              <div className="relative rounded-2xl border border-sky-400/35 bg-slate-950/88 p-1 shadow-2xl backdrop-blur-xl">
                <div className="mb-0.5 flex items-center justify-between gap-1 px-1">
                  <span className="font-mono text-[8px] font-bold tracking-wide text-sky-300 uppercase">
                    GPS
                  </span>
                  <button
                    onClick={() => setMapExpanded(true)}
                    aria-label="Expand Full World Map"
                    className="cursor-pointer rounded p-0.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                  >
                    <Maximize2 size={10} />
                  </button>
                </div>
                <svg
                  viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
                  onClick={() => setMapExpanded(true)}
                  className="block h-[72px] w-[72px] cursor-pointer overflow-visible"
                >
                  <circle
                    cx={lakePt.mx}
                    cy={lakePt.my}
                    r={lakeRadiusPx}
                    fill="rgba(14,165,233,0.2)"
                    stroke="rgba(56,189,248,0.35)"
                    strokeWidth="0.9"
                  />
                  <polygon
                    points={roadPolygonPoints}
                    fill="none"
                    stroke="rgba(148,163,184,0.45)"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={roadPolygonPoints}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  {WORLD_DESTINATIONS.map((d) => {
                    const pt = worldToMap(d.stopPos[0], d.stopPos[2]);
                    const hasKey = collectedKeys.includes(d.id);
                    return (
                      <circle
                        key={d.id}
                        cx={pt.mx}
                        cy={pt.my}
                        r={nearbyDest?.id === d.id ? 6 : 4.2}
                        fill={hasKey ? "#34d399" : d.accent}
                        stroke={hasKey ? "#fbbf24" : "#020617"}
                        strokeWidth="1.4"
                      />
                    );
                  })}
                  <rect
                    x={homePt.mx - 4.5}
                    y={homePt.my - 4.5}
                    width="9"
                    height="9"
                    rx="2"
                    fill={garageUnlocked ? "#fbbf24" : "#fb7185"}
                    stroke="#020617"
                    strokeWidth="1.3"
                  />
                  <g
                    transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${
                      (-hud.yaw * 180) / Math.PI + 180
                    })`}
                  >
                    <polygon points="0,-6.5 4.5,4.5 0,2 -4.5,4.5" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.2" />
                  </g>
                </svg>
              </div>

              {showTouchControls && (
                <div className="flex items-center gap-1.5 touch-none">
                  <button
                    {...bindHold("left")}
                    aria-label="Steer Left"
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/88 text-white shadow-lg backdrop-blur-md active:scale-95 active:bg-sky-500"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <button
                    {...bindHold("right")}
                    aria-label="Steer Right"
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/88 text-white shadow-lg backdrop-blur-md active:scale-95 active:bg-sky-500"
                  >
                    <ArrowRight size={20} />
                  </button>
                </div>
              )}
            </div>

            {/* Right Thumb Column: Compact Speedo + Cam/Exit Pills + Brake/Gas Pedals */}
            <div className="pointer-events-auto flex flex-col items-end gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onCycleCamera}
                  aria-label="Cycle Camera"
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-slate-950/88 px-2.5 text-[10px] font-bold text-white shadow backdrop-blur-md active:scale-95"
                >
                  <Camera size={12} className="text-sky-300" />
                  <span>{cameraView === "chase" ? "3rd" : cameraView === "cockpit" ? "In" : "Cine"}</span>
                </button>
                <button
                  onClick={onToggleExitEnter}
                  disabled={isTransitioning}
                  aria-label={experiencePhase === "on_foot" ? "Enter Car" : "Step Out"}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-slate-950/88 px-2.5 text-[10px] font-bold text-white shadow backdrop-blur-md active:scale-95 disabled:opacity-50"
                >
                  {experiencePhase === "on_foot" ? (
                    <>
                      <Car size={12} className="text-emerald-300" />
                      <span>{hud.nearCar ? "Enter" : "Car"}</span>
                    </>
                  ) : (
                    <>
                      <Footprints size={12} className="text-amber-300" />
                      <span>Exit</span>
                    </>
                  )}
                </button>
              </div>

              {experiencePhase === "driving" && (
                <div className="flex items-center gap-2 rounded-2xl border border-sky-400/35 bg-slate-950/88 px-2.5 py-1.5 shadow-xl backdrop-blur-xl">
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-lg leading-none font-black text-white">
                        {hud.kmh}
                      </span>
                      <span className="font-mono text-[8px] font-bold text-sky-300">KM/H</span>
                    </div>
                    <div className="mt-1 h-1 w-12 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-rose-500 transition-all duration-75"
                        style={{ width: `${rpmPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-500/15 font-mono text-xs font-black text-cyan-300">
                    {hud.gear}
                  </div>
                </div>
              )}

              {showTouchControls && (
                <div className="flex items-center gap-1.5 touch-none">
                  <button
                    {...bindHold("backward")}
                    aria-label="Brake or Reverse"
                    className="flex h-12 w-13 flex-col items-center justify-center rounded-2xl border border-rose-400/45 bg-rose-950/85 text-[9px] font-extrabold text-rose-200 shadow-lg backdrop-blur-md active:scale-95 active:bg-rose-600"
                  >
                    <ArrowDown size={15} />
                    <span>BRK</span>
                  </button>
                  <button
                    {...bindHold("forward")}
                    aria-label="Accelerate"
                    className="flex h-12 w-15 flex-col items-center justify-center rounded-2xl border border-emerald-400/55 bg-emerald-600/92 text-[9px] font-extrabold text-white shadow-lg backdrop-blur-md active:scale-95 active:bg-emerald-500"
                  >
                    <ArrowUp size={16} />
                    <span>GAS</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ---------- TABLET & DESKTOP (>= 640px) FULL HUD ---------- */}
          <div className="hidden items-end justify-between gap-2 sm:flex">
            {/* Bottom-Left: Responsive Always-Visible Mini-World Radar Map + Keyboard Hints */}
            <div className="pointer-events-auto flex items-end gap-2.5">
              <div className="relative rounded-2xl border border-sky-400/35 bg-slate-950/88 p-1.5 shadow-2xl backdrop-blur-xl">
                <div className="mb-0.5 flex items-center justify-between px-1">
                  <span className="font-mono text-[9px] font-bold tracking-wider text-sky-300 uppercase">
                    Mini World Map
                  </span>
                  <button
                    onClick={() => setMapExpanded(true)}
                    aria-label="Expand Full World Map"
                    title="Expand Interactive Mini-World Map"
                    className="cursor-pointer rounded p-0.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                  >
                    <Maximize2 size={10} />
                  </button>
                </div>
                <svg
                  viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
                  onClick={() => setMapExpanded(true)}
                  className="block h-[116px] w-[116px] cursor-pointer overflow-visible"
                >
                  <circle
                    cx={lakePt.mx}
                    cy={lakePt.my}
                    r={lakeRadiusPx}
                    fill="rgba(14,165,233,0.2)"
                    stroke="rgba(56,189,248,0.35)"
                    strokeWidth="0.9"
                  />
                  <polygon
                    points={roadPolygonPoints}
                    fill="none"
                    stroke="rgba(148,163,184,0.45)"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={roadPolygonPoints}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  {WORLD_DESTINATIONS.map((d) => {
                    const pt = worldToMap(d.stopPos[0], d.stopPos[2]);
                    const hasKey = collectedKeys.includes(d.id);
                    return (
                      <g
                        key={d.id}
                        className={isTransitioning ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isTransitioning) return;
                          onTeleportDestination(d.id);
                        }}
                      >
                        <circle
                          cx={pt.mx}
                          cy={pt.my}
                          r={nearbyDest?.id === d.id ? 6 : 4.2}
                          fill={hasKey ? "#34d399" : d.accent}
                          stroke={hasKey ? "#fbbf24" : "#020617"}
                          strokeWidth="1.4"
                        />
                      </g>
                    );
                  })}
                  <g
                    className={isTransitioning ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isTransitioning) return;
                      onTeleportHome();
                    }}
                  >
                    <rect
                      x={homePt.mx - 4.5}
                      y={homePt.my - 4.5}
                      width="9"
                      height="9"
                      rx="2"
                      fill={garageUnlocked ? "#fbbf24" : "#fb7185"}
                      stroke="#020617"
                      strokeWidth="1.3"
                    />
                  </g>
                  <g
                    transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${
                      (-hud.yaw * 180) / Math.PI + 180
                    })`}
                  >
                    <polygon points="0,-6.5 4.5,4.5 0,2 -4.5,4.5" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.2" />
                  </g>
                </svg>
              </div>

              <div className="hidden space-y-1 rounded-2xl border border-white/15 bg-slate-950/78 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md lg:block">
                <p className="font-mono text-[10px] font-bold text-sky-300 uppercase">
                  {autoTourActive
                    ? "Auto-Tour Autopilot Active"
                    : experiencePhase === "on_foot"
                      ? "On-Foot Controls"
                      : "Driving Controls"}
                </p>
                <p>WASD/Arrows: Drive · E: Enter/Exit Car · C: Cam · Space: Brake</p>
                <p className="text-emerald-300">
                  {hud.isStopped
                    ? "Vehicle stopped — Drag mouse 360° & scroll wheel to inspect!"
                    : "Read 3D billboards on every building while driving!"}
                </p>
              </div>
            </div>

            {/* Bottom-Right: Speedometer & Vehicle Controls */}
            <div className="pointer-events-auto ml-auto flex items-end gap-2">
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={onCycleCamera}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:border-sky-300"
                >
                  <Camera size={13} className="text-sky-300" />
                  <span>
                    {cameraView === "chase"
                      ? "3rd Person (C)"
                      : cameraView === "cockpit"
                        ? "Cockpit (C)"
                        : "Cinematic (C)"}
                  </span>
                </button>
                <button
                  onClick={onToggleExitEnter}
                  disabled={isTransitioning}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {experiencePhase === "on_foot" ? (
                    <>
                      <Car size={13} className="text-emerald-300" />
                      <span>{hud.nearCar ? "Enter Car (E)" : "Return to Car"}</span>
                    </>
                  ) : (
                    <>
                      <Footprints size={13} className="text-amber-300" />
                      <span>Step Out (E)</span>
                    </>
                  )}
                </button>
              </div>

              {experiencePhase === "driving" && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-sky-400/30 bg-slate-950/88 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-3xl font-black text-white">
                        {hud.kmh}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-sky-300">
                        KM/H
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 via-cyan-400 to-rose-500 transition-all duration-75"
                        style={{ width: `${rpmPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 font-mono text-base font-black text-cyan-300">
                    {hud.gear}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tablet / Wide Touch Pad Row */}
          {showTouchControls && (
            <div className="hidden items-center justify-between gap-3 pt-0.5 sm:flex">
              <div className="pointer-events-auto flex items-center gap-2 touch-none">
                <button
                  {...bindHold("left")}
                  aria-label="Steer Left"
                  className="flex h-14 w-16 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/85 text-white shadow-lg active:scale-95 active:bg-sky-500"
                >
                  <ArrowLeft size={22} />
                </button>
                <button
                  {...bindHold("right")}
                  aria-label="Steer Right"
                  className="flex h-14 w-16 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/85 text-white shadow-lg active:scale-95 active:bg-sky-500"
                >
                  <ArrowRight size={22} />
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-2 touch-none">
                <button
                  {...bindHold("backward")}
                  aria-label="Brake or Reverse"
                  className="flex h-14 w-16 flex-col items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-950/80 text-[10px] font-extrabold text-rose-200 shadow-lg active:scale-95 active:bg-rose-600"
                >
                  <ArrowDown size={16} />
                  <span>BRAKE</span>
                </button>
                <button
                  {...bindHold("forward")}
                  aria-label="Accelerate"
                  className="flex h-14 w-20 flex-col items-center justify-center rounded-2xl border border-emerald-400/50 bg-emerald-600/90 text-[11px] font-extrabold text-white shadow-lg active:scale-95 active:bg-emerald-500"
                >
                  <ArrowUp size={18} />
                  <span>GAS</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== EXPANDED INTERACTIVE MINI-WORLD GPS MAP MODAL ==================== */}
      {mapExpanded && isExploring && !paused && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md"
          onClick={() => setMapExpanded(false)}
        >
          <div
            className="w-[min(460px,calc(100vw-24px))] space-y-3 rounded-3xl border border-sky-400/40 bg-slate-900/95 p-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider text-sky-300 uppercase">
                  Ashis&apos;s Mini World GPS
                </p>
                <h3 className="font-display text-base font-extrabold text-white">
                  Tap any destination pin to drive/jump there
                </h3>
              </div>
              <button
                onClick={() => setMapExpanded(false)}
                aria-label="Close Mini World Map"
                className="cursor-pointer rounded-full bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#060f23] p-2">
              <svg viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`} className="mx-auto block aspect-square w-full max-w-[300px] overflow-visible">
                <circle
                  cx={lakePt.mx}
                  cy={lakePt.my}
                  r={lakeRadiusPx}
                  fill="rgba(14,165,233,0.22)"
                  stroke="rgba(56,189,248,0.45)"
                  strokeWidth="0.9"
                />
                <text
                  x={lakePt.mx}
                  y={lakePt.my + 1.5}
                  textAnchor="middle"
                  fill="#7dd3fc"
                  fontSize="4.2"
                  fontWeight="700"
                >
                  LAKE
                </text>
                <polygon
                  points={roadPolygonPoints}
                  fill="none"
                  stroke="rgba(148,163,184,0.4)"
                  strokeWidth="5.5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={roadPolygonPoints}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {WORLD_DESTINATIONS.map((d) => {
                  const pt = worldToMap(d.stopPos[0], d.stopPos[2]);
                  const hasKey = collectedKeys.includes(d.id);
                  return (
                    <g
                      key={d.id}
                      className={isTransitioning ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                      onClick={() => {
                        if (isTransitioning) return;
                        onTeleportDestination(d.id);
                        setMapExpanded(false);
                      }}
                    >
                      <circle
                        cx={pt.mx}
                        cy={pt.my}
                        r={nearbyDest?.id === d.id ? 6.2 : 4.8}
                        fill={hasKey ? "#34d399" : d.accent}
                        stroke={hasKey ? "#fbbf24" : "#020617"}
                        strokeWidth="1.2"
                      />
                      <text
                        x={pt.mx}
                        y={pt.my - 6.5}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="3.9"
                        fontWeight="800"
                      >
                        {d.number}·{d.shortLabel}
                      </text>
                    </g>
                  );
                })}
                <g
                  className={isTransitioning ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
                  onClick={() => {
                    if (isTransitioning) return;
                    onTeleportHome();
                    setMapExpanded(false);
                  }}
                >
                  <rect
                    x={homePt.mx - 4.5}
                    y={homePt.my - 4.5}
                    width="9"
                    height="9"
                    rx="2"
                    fill={garageUnlocked ? "#fbbf24" : "#fb7185"}
                    stroke="#020617"
                    strokeWidth="1.1"
                  />
                  <text
                    x={homePt.mx}
                    y={homePt.my - 6.2}
                    textAnchor="middle"
                    fill={garageUnlocked ? "#fde68a" : "#fda4af"}
                    fontSize="3.9"
                    fontWeight="800"
                  >
                    HOME
                  </text>
                </g>
                <g
                  transform={`translate(${playerPt.mx}, ${playerPt.my}) rotate(${
                    (-hud.yaw * 180) / Math.PI + 180
                  })`}
                >
                  <polygon points="0,-6.5 4.5,4.5 0,2 -4.5,4.5" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
                </g>
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span>Keys Collected: {collectedKeys.length} / 7</span>
              <span>
                Home Garage:{" "}
                <strong className={garageUnlocked ? "text-emerald-300" : "text-amber-300"}>
                  {garageUnlocked ? "Unlocked" : "Locked"}
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PAUSE & SEASON / GRAPHICS SETTINGS OVERLAY ==================== */}
      {paused && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-lg"
          onClick={onTogglePause}
        >
          <div
            className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-sky-400/30 bg-slate-900/95 p-4 text-white shadow-2xl sm:space-y-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-sky-300" />
                <h2 className="font-display text-lg font-extrabold sm:text-xl">
                  World Menu &amp; Settings
                </h2>
              </div>
              <button
                onClick={onTogglePause}
                className="cursor-pointer rounded-full bg-sky-500 px-4 py-1.5 text-xs font-extrabold text-slate-950"
              >
                Resume
              </button>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-slate-300 uppercase">
                Graphics Quality Preset
              </p>
              <div className="grid grid-cols-4 gap-2">
                {["low", "medium", "high", "ultra"].map((q) => (
                  <button
                    key={q}
                    onClick={() => onChangeGraphics(q)}
                    className={`cursor-pointer rounded-xl py-2 text-xs font-bold capitalize transition ${
                      graphicsQuality === q
                        ? "bg-sky-500 text-slate-950"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-slate-300 uppercase">
                <Compass size={12} className="mr-1 inline" /> Jump to Any Portfolio Destination
              </p>
              <div className="flex flex-wrap gap-1.5">
                {WORLD_DESTINATIONS.map((d) => (
                  <button
                    key={d.id}
                    disabled={isTransitioning}
                    onClick={() => {
                      onTeleportDestination(d.id);
                      onTogglePause();
                    }}
                    className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-sky-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {d.number}. {d.shortLabel}
                  </button>
                ))}
                <button
                  disabled={isTransitioning}
                  onClick={() => {
                    onTeleportHome();
                    onTogglePause();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Home size={12} />
                  <span>Ashis&apos;s Home Garage</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                disabled={isTransitioning}
                onClick={() => {
                  onToggleAutoTour();
                  onTogglePause();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/35 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Bot size={14} />
                <span>{autoTourActive ? "Stop Auto-Tour" : "Start Auto-Tour Journey"}</span>
              </button>
              <button
                onClick={onCycleSeasonMode}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
              >
                <SeasonIcon size={14} />
                <span>Season: {seasonMode === "auto" ? "Auto Cycle" : seasonLabel}</span>
              </button>
              <button
                onClick={onToggleMute}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{muted ? "Sound: Off" : "Sound: On"}</span>
              </button>
              <button
                onClick={onToggleTouchControls}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
              >
                <Sparkles size={14} />
                <span>Touch Pad: {showTouchControls ? "Shown" : "Hidden"}</span>
              </button>
              <button
                onClick={() => {
                  onResetCar();
                  onTogglePause();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
              >
                <RotateCcw size={14} />
                <span>Reset Car to Start</span>
              </button>
              <button
                onClick={onBackToPortfolio}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
              >
                <ArrowLeft size={14} />
                <span>Back to Portfolio</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
