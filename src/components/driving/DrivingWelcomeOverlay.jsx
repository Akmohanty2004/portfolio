import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Bot, Car, Compass, MessageSquare, RotateCcw, Trophy } from "lucide-react";

/**
 * Handles:
 * - Act 1 Welcome Screen (with SIT INSIDE, AUTO-TOUR JOURNEY, and EXPLORE MY WORLD)
 * - Act 2 Cockpit Prompt ("Ready to explore my professional journey?")
 * - Finale Victory / Game Complete Modal after visiting all 7 destinations
 */
export function DrivingWelcomeOverlay({
  experiencePhase,
  autoTourActive,
  gameComplete,
  vehicleType = "car",
  onSitInside,
  onStartAutoTour,
  onExploreOnFoot,
  onStartJourney,
  onFreeRoamAfterVictory,
  onReplayAutoTour,
  onOpenContactAfterVictory,
  onBackToPortfolio,
}) {
  if (gameComplete) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-xl space-y-5 rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-slate-900/95 via-[#081730]/95 to-slate-950/95 p-6 text-center text-white shadow-2xl sm:p-8"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 text-slate-950 shadow-xl shadow-amber-500/30">
            <Trophy size={32} />
          </div>

          <div className="space-y-1.5">
            <span className="inline-block rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.18em] text-emerald-200 uppercase">
              PARKED IN HOME GARAGE 🏆 · 7 / 7 KEYS COLLECTED
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome Home — Journey Complete!
            </h2>
            <p className="text-sm font-medium text-sky-100 sm:text-base">
              All 7 resume sections explored, golden keys unlocked, and car parked safely inside Ashis&apos;s smart garage.
            </p>
            <p className="text-xs font-semibold text-emerald-300 sm:text-sm">
              Thank you for exploring Ashis&apos;s Mini World!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-left sm:grid-cols-4">
            {[
              ["07 / 07", "Keys"],
              ["05", "Projects"],
              ["03", "Internships"],
              ["HOME", "Parked 🏠"],
            ].map(([val, lbl]) => (
              <div
                key={lbl}
                className="rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 text-center"
              >
                <div className="font-mono text-lg font-black text-sky-300">{val}</div>
                <div className="text-[11px] font-semibold text-slate-200">{lbl}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              onClick={onBackToPortfolio}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-xl shadow-emerald-500/30 transition hover:brightness-110"
            >
              <ArrowLeft size={15} />
              <span>Go to Portfolio</span>
            </button>
            <button
              onClick={onFreeRoamAfterVictory}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
            >
              <Car size={15} />
              <span>Free Roam Drive</span>
            </button>
            <button
              onClick={onReplayAutoTour}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
            >
              <RotateCcw size={15} />
              <span>Replay Auto-Tour</span>
            </button>
            <button
              onClick={onOpenContactAfterVictory}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-5 py-2.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30"
            >
              <MessageSquare size={15} />
              <span>Contact Ashis</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (experiencePhase === "welcome") {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 pt-14 pb-5 sm:p-6 sm:pt-16 sm:pb-6">
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-xl rounded-3xl border border-white/15 bg-slate-950/62 px-5 py-3.5 text-center shadow-2xl backdrop-blur-md"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-500/15 px-3.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.18em] text-sky-200 uppercase sm:text-[11px]">
            ASHIS&apos;S MINI WORLD – DRIVE INTO MY JOURNEY
          </span>
          <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Welcome to my world.{" "}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent">
              Your journey starts here.
            </span>
          </h2>
          <p className="mt-1.5 text-xs font-medium text-slate-100 sm:text-sm">
            Collect all 7 Golden Section Keys, unlock Ashis&apos;s smart Home Garage & park inside — or launch Auto-Tour.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5"
        >
          <button
            onClick={onSitInside}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-5 py-3 text-xs font-extrabold tracking-wide text-white shadow-xl shadow-sky-500/35 ring-1 ring-white/30 transition hover:scale-[1.03] hover:brightness-110 sm:px-6 sm:py-3.5 sm:text-sm"
          >
            <Car size={17} />
            <span>SIT INSIDE 🚗</span>
          </button>

          <button
            onClick={onStartAutoTour}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-5 py-3 text-xs font-extrabold tracking-wide text-slate-950 shadow-xl shadow-emerald-500/35 ring-1 ring-white/30 transition hover:scale-[1.03] hover:brightness-110 sm:px-6 sm:py-3.5 sm:text-sm"
          >
            <Bot size={17} />
            <span>AUTO-TOUR JOURNEY</span>
          </button>

          <button
            onClick={onExploreOnFoot}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-slate-950/75 px-5 py-3 text-xs font-bold tracking-wide text-white shadow-xl backdrop-blur-md transition hover:border-sky-300 hover:bg-slate-900 sm:px-6 sm:py-3.5 sm:text-sm"
          >
            <Compass size={16} />
            <span>EXPLORE MY WORLD</span>
          </button>
        </motion.div>
      </div>
    );
  }

  if (experiencePhase === "boarding" || experiencePhase === "reboarding" || experiencePhase === "exiting") {
    const isBike = vehicleType === "bike";
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
        <div className="rounded-full border border-sky-400/35 bg-slate-950/85 px-5 py-2 font-mono text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-md">
          {experiencePhase === "exiting"
            ? isBike
              ? "Stepping off AKM RR-1000 Superbike..."
              : "Opening driver door & stepping out..."
            : autoTourActive
              ? `Auto-Tour: ${isBike ? "Mounting Superbike" : "Boarding car"} & engaging autopilot...`
              : isBike
                ? "Mounting AKM RR-1000 Superbike..."
                : "Opening driver door & taking the wheel..."}
        </div>
      </div>
    );
  }

  if (experiencePhase === "cockpit_ready") {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-end p-4 pb-8 sm:p-6 sm:pb-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="pointer-events-auto w-full max-w-md space-y-4 rounded-3xl border border-sky-400/35 bg-slate-950/85 p-5 text-center shadow-2xl backdrop-blur-xl sm:p-6"
        >
          <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-300 uppercase sm:text-[11px]">
            Driver Cockpit Active · Drag to inspect interior
          </p>
          <h3 className="font-display text-xl font-extrabold text-white sm:text-2xl">
            Ready to explore my professional journey?
          </h3>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              onClick={onStartJourney}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-5 py-3 text-xs font-extrabold tracking-wide text-slate-950 shadow-xl transition hover:brightness-110 sm:text-sm"
            >
              <span>START THE JOURNEY</span>
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onStartAutoTour}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-4 py-3 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
            >
              <Bot size={15} />
              <span>Auto Drive</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return null;
}
