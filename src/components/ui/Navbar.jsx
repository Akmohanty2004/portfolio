import { useState } from "react";
import { motion } from "framer-motion";
import { Download, Menu, Play, Square, X } from "lucide-react";
import { NAV_SECTIONS, PROFILE } from "../../constants/portfolioData";
import { DayNightToggle } from "./DayNightToggle";

const NAVBAR_SECTIONS = NAV_SECTIONS.filter((sec) => sec.id !== "thankyou");

export function Navbar({
  isDayMode,
  onToggleTheme,
  activeSectionId,
  scrollProgress,
  tourActive,
  onStartTour,
  onStopTour,
  onNavigate,
  onOpenResume,
  onEnterDrivingWorld,
  onPreloadDrivingWorld,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="fixed top-3.5 left-1/2 z-50 w-[min(1320px,calc(100%-32px))] -translate-x-1/2 sm:w-[min(1320px,calc(100%-48px))] lg:w-[min(1320px,calc(100%-80px))]">
      {/* Creative Split Floating Minimal Header — Full-Width Edge-Aligned Layout */}
      <div className="flex items-center justify-between gap-4">
        {/* Left: Compact Floating Brand Emblem */}
        <button
          onClick={() => handleLink("home")}
          className="group flex cursor-pointer items-center gap-2.5 bg-transparent text-left"
        >
          <span className="font-display flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-xs font-extrabold text-white shadow-lg shadow-sky-500/30 transition-transform group-hover:scale-105">
            {PROFILE.brandShort}
          </span>
          <div className="hidden sm:block">
            <div className="font-display text-sm font-bold leading-tight text-white [text-shadow:0_1px_4px_rgba(2,6,23,0.92)]">
              {PROFILE.name}
            </div>
            <div
              className={`font-mono text-[10px] font-bold tracking-wider uppercase [text-shadow:0_1px_4px_rgba(2,6,23,0.9)] ${
                isDayMode ? "text-amber-200" : "text-sky-300"
              }`}
            >
              {isDayMode ? "Day World" : "Space Universe"}
            </div>
          </div>
        </button>

        {/* Center: Sleek Translucent Floating Navigation Dock with Animated Active Pill */}
        <nav
          aria-label="Primary Navigation"
          className={`hidden items-center gap-0.5 rounded-full px-2 py-1.5 backdrop-blur-md transition-colors duration-1000 lg:flex ${
            isDayMode
              ? "bg-white/60 text-slate-800 shadow-lg shadow-slate-900/5"
              : "bg-slate-950/45 text-slate-200 shadow-lg shadow-black/30"
          }`}
        >
          {NAVBAR_SECTIONS.map((sec) => {
            const active =
              activeSectionId === sec.id ||
              (sec.id === "contact" && activeSectionId === "thankyou");
            return (
              <button
                key={sec.id}
                onClick={() => handleLink(sec.id)}
                className={`relative cursor-pointer whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-semibold transition-colors xl:px-3 xl:text-xs ${
                  active
                    ? isDayMode
                      ? "text-white"
                      : "text-white"
                    : isDayMode
                      ? "text-slate-700 hover:text-sky-700"
                      : "text-slate-300 hover:text-sky-300"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className={`absolute inset-0 -z-10 rounded-full ${
                      isDayMode
                        ? "bg-gradient-to-r from-sky-600 to-blue-600"
                        : "bg-gradient-to-r from-sky-500/80 to-indigo-600/80"
                    }`}
                  />
                )}
                {sec.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Floating Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onEnterDrivingWorld}
            onMouseEnter={onPreloadDrivingWorld}
            onFocus={onPreloadDrivingWorld}
            onTouchStart={onPreloadDrivingWorld}
            title="Launch Separate Open-World 3D Driving Experience (/3d-world)"
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 px-3 py-2 text-[11px] font-extrabold tracking-wide text-white shadow-lg shadow-sky-500/30 ring-1 ring-white/30 transition hover:scale-[1.03] hover:brightness-110"
          >
            <span>ENTER MY 3D WORLD 🚗</span>
          </button>

          <button
            onClick={tourActive ? onStopTour : onStartTour}
            title={tourActive ? "Stop Guided 3D Tour" : "Play Full Guided 3D Tour (Start to Finish)"}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110 sm:px-3 ${
              tourActive
                ? "bg-gradient-to-r from-amber-500 to-rose-600 shadow-amber-500/25"
                : "bg-gradient-to-r from-cyan-500 to-blue-600 shadow-cyan-500/25"
            }`}
          >
            {tourActive ? <Square size={12} /> : <Play size={12} />}
            <span className="hidden xl:inline">{tourActive ? "Stop Tour" : "Play Tour"}</span>
          </button>

          <DayNightToggle isDayMode={isDayMode} onToggle={onToggleTheme} />

          <button
            onClick={onOpenResume}
            className="hidden cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 sm:inline-flex"
          >
            <Download size={14} /> Resume
          </button>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle Menu"
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full backdrop-blur-md lg:hidden ${
              isDayMode
                ? "bg-white/75 text-slate-900 shadow"
                : "bg-slate-950/60 text-white"
            }`}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Hairline Floating Scroll Progress Bar */}
      <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full transition-all duration-150 ${
            isDayMode
              ? "bg-gradient-to-r from-sky-600 via-emerald-500 to-amber-500"
              : "bg-gradient-to-r from-cyan-400 via-sky-500 to-purple-500"
          }`}
          style={{ width: `${Math.round(scrollProgress * 100)}%` }}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`mt-2 flex flex-col gap-1 rounded-2xl p-3 backdrop-blur-xl lg:hidden ${
            isDayMode
              ? "bg-white/90 text-slate-900 shadow-xl"
              : "bg-slate-950/85 text-slate-50 shadow-2xl"
          }`}
        >
          {NAVBAR_SECTIONS.map((sec) => {
            const active =
              activeSectionId === sec.id ||
              (sec.id === "contact" && activeSectionId === "thankyou");
            return (
              <button
                key={sec.id}
                onClick={() => handleLink(sec.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-left text-sm font-semibold ${
                  active
                    ? isDayMode
                      ? "bg-sky-600 text-white"
                      : "bg-sky-500/25 text-sky-300"
                    : ""
                }`}
              >
                {sec.label}
              </button>
            );
          })}
          <button
            onClick={() => {
              setMobileOpen(false);
              onEnterDrivingWorld?.();
            }}
            className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 py-2.5 text-sm font-extrabold text-white shadow-md"
          >
            ENTER MY 3D WORLD 🚗
          </button>
          <button
            onClick={() => {
              setMobileOpen(false);
              onOpenResume();
            }}
            className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 text-sm font-bold text-white"
          >
            <Download size={15} /> View & Download Resume PDF
          </button>
        </div>
      )}
    </header>
  );
}
