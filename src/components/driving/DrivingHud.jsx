import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bike,
  Bot,
  Camera,
  Car,
  CloudRain,
  Compass,
  Footprints,
  Home,
  KeyRound,
  Lock,
  Maximize2,
  Menu,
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
import { WORLD_DESTINATIONS } from "../../constants/drivingWorldData";
import { SvgIcon } from "../ui/SvgIcon";
import { IndiaWorldMap } from "./IndiaWorldMap";

const SEASON_DISPLAY = {
  spring: "Spring",
  summer: "Summer",
  rain: "Monsoon",
  winter: "Winter Snow",
};

/**
 * Clean, AAA-inspired Open-World HUD:
 * - Zero cluttered button rows: essential controls only in a slim top bar
 * - Real India-map GPS radar (expandable interactive teleport navigator)
 * - Sleek Car / Superbike switcher
 * - Ergonomic two-thumb responsive mobile gaming control bar
 * - Season, Audio, Graphics & Chapter Jump live neatly inside Menu & Map modals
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
  vehicleType = "car",
  collectedKeys = [],
  garageUnlocked = false,
  nearHomeGarage = false,
  onBackToPortfolio,
  onTogglePause,
  onToggleMute,
  onCycleCamera,
  onToggleExitEnter,
  onToggleVehicleType,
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

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.repeat) return;
      if (e.code === "KeyM" && (experiencePhase === "driving" || experiencePhase === "on_foot") && !paused) {
        setMapExpanded((v) => !v);
      } else if (e.code === "Escape" && mapExpanded) {
        setMapExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [experiencePhase, paused, mapExpanded]);

  const isBike = vehicleType === "bike";
  const maxKmh = isBike ? 190 : 138;
  const rpmPct = Math.min(100, Math.round((hud.kmh / maxKmh) * 100));
  const missingDests = WORLD_DESTINATIONS.filter((d) => !collectedKeys.includes(d.id));

  const activeSeasonKey = hud.activeSeason || "spring";
  const seasonLabel =
    seasonMode === "auto"
      ? SEASON_DISPLAY[activeSeasonKey] || "Auto"
      : SEASON_DISPLAY[seasonMode] || "Spring";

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

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] select-none sm:p-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* ==================== ULTRA-CLEAN SINGLE-ROW TOP BAR ==================== */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Back + Key Progress (taps to Home Garage) */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={onBackToPortfolio}
              aria-label="Back to Portfolio"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/78 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-xl transition hover:border-sky-300 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Portfolio</span>
            </button>

            {isExploring && (
              <button
                onClick={onTeleportHome}
                disabled={isTransitioning}
                title={
                  garageUnlocked
                    ? "7/7 Keys Collected — Jump to Home Garage!"
                    : `${collectedKeys.length}/7 Section Keys Collected`
                }
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-extrabold shadow-lg backdrop-blur-xl transition disabled:opacity-50 sm:px-3 sm:py-2 sm:text-xs ${
                  garageUnlocked
                    ? "border-amber-300/80 bg-amber-400 text-slate-950"
                    : "border-white/20 bg-slate-950/78 text-amber-300 hover:border-amber-300/60"
                }`}
              >
                <KeyRound size={12} />
                <span>{collectedKeys.length}/7</span>
              </button>
            )}
          </div>

          {/* Right: Car/Bike Toggle + Auto-Drive + Menu */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            {isExploring && (
              <div
                className="flex items-center rounded-full border border-white/20 bg-slate-950/80 p-0.5 shadow-lg backdrop-blur-xl"
                role="group"
                aria-label="Switch Vehicle"
              >
                <button
                  onClick={() => isBike && onToggleVehicleType?.("car")}
                  title="GT Supercar (V)"
                  aria-label="Drive Supercar"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition sm:px-3 sm:py-1.5 ${
                    !isBike
                      ? "bg-sky-500 text-slate-950 shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Car size={13} />
                  <span className="hidden md:inline">Car</span>
                </button>
                <button
                  onClick={() => !isBike && onToggleVehicleType?.("bike")}
                  title="AKM RR-1000 Superbike (V)"
                  aria-label="Ride Superbike"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition sm:px-3 sm:py-1.5 ${
                    isBike
                      ? "bg-rose-500 text-white shadow"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Bike size={13} />
                  <span className="hidden md:inline">Bike</span>
                </button>
              </div>
            )}

            <button
              onClick={onToggleAutoTour}
              disabled={isTransitioning}
              title={autoTourActive ? "Stop Auto-Drive Tour" : "Auto-Drive All 7 Chapters"}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold shadow-lg transition disabled:opacity-50 sm:px-3.5 sm:py-2 sm:text-xs ${
                autoTourActive
                  ? "bg-gradient-to-r from-amber-500 to-rose-500 text-white"
                  : "border border-emerald-400/45 bg-emerald-500/20 text-emerald-200 backdrop-blur-xl hover:bg-emerald-500/35"
              }`}
            >
              {autoTourActive ? <Square size={12} /> : <Bot size={14} />}
              <span className="hidden sm:inline">
                {autoTourActive
                  ? autoTourTargetIdx >= WORLD_DESTINATIONS.length
                    ? "Going Home"
                    : `Stop (${autoTourTargetIdx + 1}/7)`
                  : "Auto Tour"}
              </span>
              <span className="sm:hidden">{autoTourActive ? "Stop" : "Auto"}</span>
            </button>

            <button
              onClick={onTogglePause}
              aria-label="Open Menu and Settings"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/78 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-xl transition hover:border-sky-300 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              {paused ? <Play size={14} /> : <Menu size={14} />}
              <span className="hidden sm:inline">{paused ? "Resume" : "Menu"}</span>
            </button>
          </div>
        </div>

        {/* Contextual Prompts (Garage Lock/Unlock, Dismissed Chapter Card, Active Skill) */}
        <div className="flex flex-col items-start gap-2 sm:items-center">
          {nearHomeGarage && !garageUnlocked && isExploring && !paused && (
            <div className="pointer-events-auto mx-auto w-full max-w-lg rounded-2xl border border-rose-400/55 bg-slate-950/92 px-4 py-3 text-center shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-center gap-2 font-display text-xs font-extrabold text-rose-300 sm:text-sm">
                <Lock size={14} />
                <span>Garage Locked ({collectedKeys.length}/7 Keys)</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                {missingDests.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onTeleportDestination(d.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                  >
                    <KeyRound size={10} />
                    <span>{d.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {nearHomeGarage && garageUnlocked && isExploring && !paused && !autoTourActive && (
            <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/60 bg-slate-950/92 px-4 py-2 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                <Unlock size={14} />
                <span>Garage Unlocked!</span>
              </div>
              <button
                onClick={onParkInGarage}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                <Home size={13} />
                <span>Park {isBike ? "Bike" : "Car"}</span>
              </button>
            </div>
          )}

          {nearbyDest && sidePanelDismissed && isExploring && (
            <button
              onClick={() => onOpenDestination(nearbyDest)}
              className="pointer-events-auto cursor-pointer rounded-full border border-sky-400/45 bg-slate-950/85 px-4 py-1.5 text-xs font-extrabold text-sky-200 shadow-lg backdrop-blur-md hover:bg-slate-900"
            >
              View {nearbyDest.shortLabel} (F)
            </button>
          )}

          {activeSkill && isExploring && (
            <div className="flex max-w-sm items-center gap-2.5 rounded-2xl border border-cyan-400/45 bg-slate-950/88 px-3.5 py-2 shadow-2xl backdrop-blur-xl">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1">
                <SvgIcon svg={activeSkill.svg} size={20} />
              </div>
              <div className="min-w-0">
                <span className="font-display block truncate text-xs font-extrabold text-white">
                  {activeSkill.name}
                </span>
                <p className="truncate text-[10px] text-slate-300">{activeSkill.desc}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== TOP-RIGHT FLOATING INDIA GPS ON PHONE/TABLET (< lg) ==================== */}
      {isExploring && !paused && !mapExpanded && (
        <button
          onClick={() => setMapExpanded(true)}
          aria-label="Open Full India World Map"
          className="pointer-events-auto fixed top-[58px] right-2.5 z-20 flex h-[104px] w-[86px] flex-col overflow-hidden rounded-2xl border border-sky-400/45 bg-[#040f20]/90 p-1 shadow-2xl backdrop-blur-xl transition active:scale-95 lg:hidden"
        >
          <span className="mb-0.5 text-center font-mono text-[7px] leading-none font-black tracking-wider text-amber-300 uppercase">
            India GPS
          </span>
          <div className="min-h-0 flex-1 w-full">
            <IndiaWorldMap
              hud={hud}
              nearbyDest={nearbyDest}
              collectedKeys={collectedKeys}
              garageUnlocked={garageUnlocked}
              vehicleType={vehicleType}
            />
          </div>
        </button>
      )}

      {/* ==================== BOTTOM HUD: DESKTOP + SLEEK MOBILE GAMING CONTROL BAR ==================== */}
      {isExploring && !paused && (
        <>
          {/* ---------- RESPONSIVE MOBILE & TABLET (< lg) GAMING CONTROL BAR ---------- */}
          <div className="pointer-events-none flex items-end justify-between gap-2 lg:hidden">
            {/* Left Thumb: Ergonomic Steering Bar */}
            {showTouchControls ? (
              <div className="pointer-events-auto flex items-center gap-2 rounded-3xl border border-white/15 bg-slate-950/72 p-1.5 shadow-2xl backdrop-blur-xl touch-none">
                <button
                  {...bindHold("left")}
                  aria-label="Steer Left"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner transition active:scale-92 active:bg-sky-500 active:text-slate-950"
                >
                  <ArrowLeft size={24} />
                </button>
                <button
                  {...bindHold("right")}
                  aria-label="Steer Right"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner transition active:scale-92 active:bg-sky-500 active:text-slate-950"
                >
                  <ArrowRight size={24} />
                </button>
              </div>
            ) : (
              <div />
            )}

            {/* Center: Compact Live Speedometer + Gear (hidden while on foot) */}
            {experiencePhase === "driving" && (
              <div className="flex flex-col items-center rounded-2xl border border-white/15 bg-slate-950/82 px-3 py-1.5 shadow-xl backdrop-blur-xl">
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-xl leading-none font-black text-white">
                    {hud.kmh}
                  </span>
                  <span className="font-mono text-[8px] font-bold text-sky-300">KM/H</span>
                  <span
                    className={`ml-1 rounded px-1 font-mono text-[9px] font-black ${
                      isBike ? "bg-rose-500/25 text-rose-300" : "bg-sky-500/25 text-cyan-300"
                    }`}
                  >
                    G{hud.gear}
                  </span>
                </div>
                <div className="mt-1 h-1 w-16 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-75 ${
                      isBike
                        ? "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600"
                        : "bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400"
                    }`}
                    style={{ width: `${rpmPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Right Thumb: Compact Cam/Exit + Racing Brake & Tall Gas Pedals */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onCycleCamera}
                  aria-label="Switch Camera"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-950/80 text-sky-300 shadow-lg backdrop-blur-xl active:scale-92"
                >
                  <Camera size={15} />
                </button>
                <button
                  onClick={onToggleExitEnter}
                  disabled={isTransitioning}
                  aria-label={experiencePhase === "on_foot" ? "Enter Vehicle" : "Step Out"}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-950/80 text-amber-300 shadow-lg backdrop-blur-xl active:scale-92 disabled:opacity-50"
                >
                  {experiencePhase === "on_foot" ? (
                    isBike ? <Bike size={15} className="text-rose-300" /> : <Car size={15} className="text-emerald-300" />
                  ) : (
                    <Footprints size={15} />
                  )}
                </button>
              </div>

              {showTouchControls && (
                <div className="flex items-end gap-2 rounded-3xl border border-white/15 bg-slate-950/72 p-1.5 shadow-2xl backdrop-blur-xl touch-none">
                  <button
                    {...bindHold("backward")}
                    aria-label="Brake or Reverse"
                    className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl border border-rose-400/45 bg-rose-950/85 text-[9px] font-black text-rose-200 transition active:scale-92 active:bg-rose-600"
                  >
                    <ArrowDown size={15} />
                    <span>BRK</span>
                  </button>
                  <button
                    {...bindHold("forward")}
                    aria-label="Accelerate"
                    className={`flex h-16 w-14 flex-col items-center justify-center rounded-2xl border text-[10px] font-black text-white shadow-lg transition active:scale-92 ${
                      isBike
                        ? "border-rose-400/60 bg-gradient-to-b from-rose-500 to-red-700 active:brightness-110"
                        : "border-emerald-400/60 bg-gradient-to-b from-emerald-500 to-teal-700 active:brightness-110"
                    }`}
                  >
                    <ArrowUp size={18} />
                    <span>GAS</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ---------- DESKTOP (>= lg) SLEEK MINIMAL HUD ---------- */}
          <div className="hidden items-end justify-between gap-4 lg:flex">
            {/* Bottom-Left: Real India GPS Mini-Map + Concise Keybind Strip */}
            <div className="pointer-events-auto flex items-end gap-3">
              <div className="relative overflow-hidden rounded-2xl border border-sky-400/40 bg-[#040f20]/90 p-1.5 shadow-2xl backdrop-blur-xl">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="font-mono text-[9px] font-bold tracking-wider text-amber-300 uppercase">
                    India Map GPS
                  </span>
                  <button
                    onClick={() => setMapExpanded(true)}
                    aria-label="Expand Interactive India Map"
                    className="cursor-pointer rounded p-0.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                  >
                    <Maximize2 size={10} />
                  </button>
                </div>
                <div className="h-[144px] w-[132px]">
                  <IndiaWorldMap
                    hud={hud}
                    nearbyDest={nearbyDest}
                    collectedKeys={collectedKeys}
                    garageUnlocked={garageUnlocked}
                    vehicleType={vehicleType}
                    onExpand={() => setMapExpanded(true)}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-slate-950/72 px-3 py-2 font-mono text-[10px] text-slate-300 backdrop-blur-xl">
                <span className="text-sky-300">WASD</span> Drive ·{" "}
                <span className="text-rose-300">V</span> Car/Bike ·{" "}
                <span className="text-amber-300">E</span> Exit/Mount ·{" "}
                <span className="text-emerald-300">C</span> Cam ·{" "}
                <span className="text-slate-200">M</span> Map
              </div>
            </div>

            {/* Bottom-Right: Compact Action Pills + Speedometer */}
            <div className="pointer-events-auto flex items-end gap-2.5">
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={onCycleCamera}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-slate-950/82 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xl transition hover:border-sky-300"
                >
                  <Camera size={13} className="text-sky-300" />
                  <span>
                    {cameraView === "chase"
                      ? "3rd Person"
                      : cameraView === "cockpit"
                        ? isBike
                          ? "Visor View"
                          : "Cockpit"
                        : "Cinematic"}
                  </span>
                </button>
                <button
                  onClick={onToggleExitEnter}
                  disabled={isTransitioning}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/20 bg-slate-950/82 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xl transition hover:border-amber-300 disabled:opacity-50"
                >
                  {experiencePhase === "on_foot" ? (
                    <>
                      {isBike ? <Bike size={13} className="text-rose-300" /> : <Car size={13} className="text-emerald-300" />}
                      <span>{isBike ? "Mount Bike (E)" : "Enter Car (E)"}</span>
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
                <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/86 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-3xl leading-none font-black text-white">
                        {hud.kmh}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-sky-300">KM/H</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all duration-75 ${
                          isBike
                            ? "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600"
                            : "bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400"
                        }`}
                        style={{ width: `${rpmPct}%` }}
                      />
                    </div>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border font-mono text-base font-black ${
                      isBike
                        ? "border-rose-400/45 bg-rose-500/15 text-rose-300"
                        : "border-sky-400/40 bg-sky-500/15 text-cyan-300"
                    }`}
                  >
                    {hud.gear}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ==================== EXPANDED INTERACTIVE INDIA WORLD GPS MODAL ==================== */}
      {mapExpanded && isExploring && !paused && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-md"
          onClick={() => setMapExpanded(false)}
        >
          <div
            className="max-h-[92dvh] w-[min(460px,calc(100vw-24px))] space-y-3 overflow-y-auto rounded-3xl border border-sky-400/40 bg-slate-900/95 p-4 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  India Portfolio GPS Navigator
                </p>
                <h3 className="font-display text-base font-extrabold text-white">
                  Tap any pin to fast-travel
                </h3>
              </div>
              <button
                onClick={() => setMapExpanded(false)}
                aria-label="Close India Map"
                className="cursor-pointer rounded-full bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#051324] p-2">
              <IndiaWorldMap
                hud={hud}
                nearbyDest={nearbyDest}
                collectedKeys={collectedKeys}
                garageUnlocked={garageUnlocked}
                expanded
                isTransitioning={isTransitioning}
                vehicleType={vehicleType}
                onSelectDestination={(id) => {
                  onTeleportDestination(id);
                  setMapExpanded(false);
                }}
                onSelectHome={() => {
                  onTeleportHome();
                  setMapExpanded(false);
                }}
              />
            </div>

            {/* Quick Chapter Jump Chips inside Map Modal */}
            <div className="flex flex-wrap gap-1.5">
              {WORLD_DESTINATIONS.map((d) => {
                const hasKey = collectedKeys.includes(d.id);
                return (
                  <button
                    key={d.id}
                    disabled={isTransitioning}
                    onClick={() => {
                      onTeleportDestination(d.id);
                      setMapExpanded(false);
                    }}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-bold transition disabled:opacity-50 ${
                      hasKey
                        ? "border border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                        : "border border-white/15 bg-white/10 text-slate-200 hover:bg-sky-500 hover:text-slate-950"
                    }`}
                  >
                    {d.number}·{d.shortLabel}
                  </button>
                );
              })}
              <button
                disabled={isTransitioning}
                onClick={() => {
                  onTeleportHome();
                  setMapExpanded(false);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950"
              >
                <Home size={10} />
                <span>Home Garage</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONSOLIDATED WORLD MENU & SETTINGS ==================== */}
      {paused && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-lg"
          onClick={onTogglePause}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border border-sky-400/30 bg-slate-900/95 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-sky-300" />
                <h2 className="font-display text-lg font-extrabold">World Menu</h2>
              </div>
              <button
                onClick={onTogglePause}
                className="cursor-pointer rounded-full bg-sky-500 px-4 py-1.5 text-xs font-extrabold text-slate-950"
              >
                Resume
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onToggleVehicleType?.("car")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                  !isBike ? "bg-sky-500 text-slate-950" : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                <Car size={15} />
                <span>GT Supercar</span>
              </button>
              <button
                onClick={() => onToggleVehicleType?.("bike")}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                  isBike ? "bg-rose-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                <Bike size={15} />
                <span>RR-1000 Superbike</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                Graphics Quality
              </p>
              <div className="grid grid-cols-4 gap-1.5">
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
              <p className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                <Compass size={11} className="mr-1 inline" /> Jump to Destination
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
                    className="cursor-pointer rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-slate-100 hover:bg-sky-500 hover:text-slate-950 disabled:opacity-50"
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950"
                >
                  <Home size={11} />
                  <span>Home Garage</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={onCycleSeasonMode}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
              >
                <SeasonIcon size={14} className="text-amber-300" />
                <span>{seasonMode === "auto" ? `Auto · ${seasonLabel}` : seasonLabel}</span>
              </button>
              <button
                onClick={onToggleMute}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{muted ? "Sound Off" : "Sound On"}</span>
              </button>
              <button
                onClick={onToggleTouchControls}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
              >
                <Sparkles size={14} />
                <span>Touch: {showTouchControls ? "On" : "Off"}</span>
              </button>
              <button
                onClick={() => {
                  onResetCar();
                  onTogglePause();
                }}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
              >
                <RotateCcw size={14} />
                <span>Reset Start</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
