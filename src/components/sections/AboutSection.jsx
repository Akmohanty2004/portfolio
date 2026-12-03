import { ExternalLink, Mail } from "lucide-react";
import { PROFILE } from "../../constants/portfolioData";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";
import { GitHubIcon, LinkedInIcon } from "../ui/SocialIcons";

export function AboutSection({ isDayMode, onNavigate }) {
  return (
    <section
      aria-label="About Me"
      className="pointer-events-none relative flex h-full w-full select-none items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Open Stage for 3D Developer Studio Mini-World */}
        <div className="lg:col-span-5">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Studio Stage 360°" />
        </div>

        {/* RIGHT: Zero-Fade Borderless Story & Actions */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-185px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-7 lg:max-h-none lg:overflow-visible lg:py-4 lg:pr-0"
        >
          <GlassCard isDayMode={isDayMode} className="border-l-2 border-white/50 pl-4 sm:pl-8">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <img
                src={PROFILE.photo}
                alt={PROFILE.name}
                className="h-14 w-14 rounded-full object-cover object-[center_18%] ring-2 ring-sky-300 shadow-lg sm:h-20 sm:w-20"
              />
              <div>
                <span
                  className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                    isDayMode ? "text-amber-300" : "text-sky-400"
                  }`}
                >
                  02 // Walk Into My Story
                </span>
                <h2 className="font-display mt-0.5 text-2xl font-extrabold text-white sm:mt-1 sm:text-4xl">
                  About Me
                </h2>
                <div className="text-[11px] font-semibold text-sky-200 sm:text-xs">{PROFILE.heroDesignation}</div>
              </div>
            </div>

            <p className="mt-3 text-[13px] font-medium leading-relaxed text-slate-100 sm:mt-6 sm:text-base lg:text-lg">
              {PROFILE.summary}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 sm:mt-7 sm:gap-3">
              <button
                onClick={() => onNavigate("projects")}
                className="cursor-pointer rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Explore My Projects
              </button>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold backdrop-blur-md ring-1 transition sm:px-4 sm:py-2.5 sm:text-sm ${
                  isDayMode
                    ? "bg-white/85 text-slate-900 ring-white hover:bg-white [text-shadow:none]"
                    : "bg-white/10 text-white ring-white/25 hover:bg-white/20"
                }`}
              >
                <GitHubIcon size={15} /> View GitHub
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold backdrop-blur-md ring-1 transition sm:px-4 sm:py-2.5 sm:text-sm ${
                  isDayMode
                    ? "bg-sky-500/90 text-white ring-sky-300/50 hover:bg-sky-600 [text-shadow:none]"
                    : "bg-sky-500/20 text-sky-200 ring-sky-400/40 hover:bg-sky-500/30"
                }`}
              >
                <LinkedInIcon size={15} /> Connect on LinkedIn
              </a>
              <button
                onClick={() => onNavigate("contact")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold backdrop-blur-md ring-1 transition sm:px-4 sm:py-2.5 sm:text-sm ${
                  isDayMode
                    ? "bg-indigo-600/90 text-white ring-indigo-300/50 hover:bg-indigo-700 [text-shadow:none]"
                    : "bg-indigo-500/20 text-indigo-200 ring-indigo-400/40"
                }`}
              >
                <Mail size={15} /> Contact Me
              </button>
              <a
                href={PROFILE.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-white underline-offset-4 hover:underline sm:px-3 sm:text-sm"
              >
                Portfolio <ExternalLink size={14} />
              </a>
            </div>
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
