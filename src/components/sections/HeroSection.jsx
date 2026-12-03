import { motion } from "framer-motion";
import { ArrowDown, Download, ExternalLink, Mail, Play, Sparkles, Square } from "lucide-react";
import { EDUCATION, PROFILE } from "../../constants/portfolioData";
import { TypewriterText } from "../ui/TypewriterText";
import { GitHubIcon, LinkedInIcon } from "../ui/SocialIcons";

export function HeroSection({
  isDayMode,
  tourActive,
  onStartTour,
  onStopTour,
  onNavigate,
  onOpenResume,
}) {
  const crispHalo =
    "[text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]";

  return (
    <section
      aria-label="Home Hero"
      className="pointer-events-none relative flex h-full w-full items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-4">
        {/* LEFT: Zero-Fade Open Floating Identity Typography */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className={`pointer-events-auto relative py-1 sm:py-3 lg:col-span-5 lg:py-4 ${crispHalo}`}
        >
          <div
            className={`font-mono mb-2 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] uppercase sm:mb-3 sm:text-xs ${
              isDayMode ? "text-amber-300" : "text-sky-300"
            }`}
          >
            <Sparkles size={13} /> Enter My Universe
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-[54px] xl:leading-[1.05]">
            Ashis Kumar{" "}
            <span className={isDayMode ? "text-sky-200" : "text-cyan-300"}>Mohanty</span>
          </h1>

          <div
            className={`font-mono mt-1.5 text-[11px] font-bold tracking-widest uppercase sm:mt-3 sm:text-sm ${
              isDayMode ? "text-emerald-300" : "text-cyan-300"
            }`}
          >
            {PROFILE.heroSubtitle}
          </div>

          <div className="font-display mt-1.5 min-h-[1.5rem] text-base font-semibold sm:mt-2.5 sm:min-h-[1.8rem] sm:text-2xl">
            <TypewriterText words={PROFILE.typingRoles} isDayMode={isDayMode} />
          </div>

          <p className="mt-2 max-w-lg text-xs font-medium leading-relaxed text-slate-100 sm:mt-3 sm:text-base">
            &ldquo;{PROFILE.heroTagline}&rdquo;
          </p>

          {/* Floating Capsule CTAs */}
          <div className="mt-3.5 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
            <button
              onClick={() => onNavigate("about")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-sky-500/30 transition hover:scale-[1.03] sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
            >
              Explore My Universe <ArrowDown size={14} />
            </button>

            <button
              onClick={tourActive ? onStopTour : onStartTour}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-xl transition hover:scale-[1.03] sm:gap-2 sm:px-5 sm:py-3 sm:text-sm ${
                tourActive
                  ? "bg-gradient-to-r from-amber-500 to-rose-600 shadow-amber-500/25"
                  : "bg-gradient-to-r from-cyan-500 to-sky-600 shadow-cyan-500/25"
              }`}
            >
              {tourActive ? <Square size={13} /> : <Play size={13} />}
              {tourActive ? "Stop 3D Tour" : "Auto-Tour Universe"}
            </button>

            <button
              onClick={onOpenResume}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-emerald-500/25 transition hover:scale-[1.03] sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
            >
              <Download size={14} /> Download Resume
            </button>
          </div>

          {/* Open Social Links */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-bold sm:mt-5 sm:gap-5 sm:text-sm">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-white transition hover:text-sky-300"
            >
              <GitHubIcon size={16} /> GitHub
            </a>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sky-200 transition hover:text-white"
            >
              <LinkedInIcon size={16} /> LinkedIn
            </a>
            <button
              onClick={() => onNavigate("contact")}
              className="inline-flex cursor-pointer items-center gap-1.5 text-amber-200 transition hover:text-white"
            >
              <Mail size={16} /> Contact Me
            </button>
          </div>
        </motion.div>

        {/* CENTER: Unobstructed Stage for Full-Body 3D Character on Circular Platform */}
        <div className="flex flex-col items-center justify-center lg:col-span-3">
          <div className="h-[150px] w-full sm:h-[240px] lg:h-[430px]" aria-hidden="true" />
        </div>

        {/* RIGHT: Zero-Fade Open Floating Overview & Inline Highlights */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className={`pointer-events-auto relative border-l-2 border-white/40 pl-4 py-2 sm:pl-5 sm:py-3 lg:col-span-4 lg:pl-7 lg:py-4 ${crispHalo}`}
        >
          <div
            className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
              isDayMode ? "text-amber-300" : "text-sky-300"
            }`}
          >
            {isDayMode ? "☀️ Day Natural World" : "✦ Night Space Universe"}
          </div>

          <h2 className="font-display mt-1 text-lg font-extrabold leading-snug text-white sm:mt-2 sm:text-[26px]">
            {PROFILE.heroDesignation}
          </h2>

          <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-100 sm:mt-3 sm:text-sm">
            Scroll down to follow my 3D journey through Education, Internships, Technical Galaxy, and Featured Projects.
          </p>

          {/* Borderless Inline Highlights Strip */}
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-white/30 py-2.5 sm:mt-5 sm:gap-x-5 sm:gap-y-3 sm:py-3.5">
            {[
              { val: EDUCATION.cgpa, lbl: "B.Tech CSE CGPA" },
              { val: "3", lbl: "Tech Internships" },
              { val: "5", lbl: "3D Projects" },
              { val: "3", lbl: "IIT KGP & CISCO" },
            ].map((stat) => (
              <div key={stat.lbl}>
                <div
                  className={`font-display text-lg font-extrabold ${
                    isDayMode ? "text-amber-300" : "text-cyan-300"
                  }`}
                >
                  {stat.val}
                </div>
                <div className="text-xs font-semibold text-slate-100">{stat.lbl}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("projects")}
              className="cursor-pointer rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
            >
              Explore 3D Projects →
            </button>
            <a
              href={PROFILE.portfolioUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold backdrop-blur-md transition ${
                isDayMode
                  ? "bg-white/85 text-slate-900 shadow hover:bg-white [text-shadow:none]"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              Live Portfolio <ExternalLink size={12} />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
