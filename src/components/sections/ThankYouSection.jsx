import { ArrowUp, Download, Heart, Mail, Sparkles } from "lucide-react";
import { PROFILE } from "../../constants/portfolioData";
import { ResponsiveScrollArea } from "../ui/ResponsiveScrollArea";
import { GitHubIcon, LinkedInIcon } from "../ui/SocialIcons";

export function ThankYouSection({ isDayMode, onNavigate, onOpenResume }) {
  const crispHalo =
    "[text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]";

  return (
    <section
      aria-label="Thank You Finale"
      className="pointer-events-none relative flex h-full w-full items-start px-5 pt-[74px] pb-20 sm:px-8 sm:pt-24 lg:items-center lg:px-12 lg:pt-24 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-4">
        {/* LEFT: Warm Finale Thank You Message */}
        <ResponsiveScrollArea className={`pointer-events-auto max-h-[calc(100dvh-140px)] overflow-y-auto py-1 pr-1 sm:py-3 lg:col-span-4 lg:max-h-[calc(100dvh-120px)] lg:py-4 lg:pr-0 ${crispHalo}`}>
          <div
            className={`font-mono mb-2 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] uppercase sm:mb-3 sm:text-xs ${
              isDayMode ? "text-amber-300" : "text-sky-300"
            }`}
          >
            <Sparkles size={13} /> 09 // Grand Finale
          </div>

          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl xl:text-[54px] xl:leading-[1.06]">
            Thank You{" "}
            <span className={isDayMode ? "text-amber-300" : "text-cyan-300"}>For Visiting!</span>
          </h2>

          <p className="mt-2.5 max-w-md text-xs font-medium leading-relaxed text-slate-100 sm:mt-4 sm:text-base">
            Thank you for walking through my interactive 3D development universe. I&apos;m excited to bring creativity, clean engineering, and full-stack problem solving to your team.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 [text-shadow:none] sm:mt-6 sm:gap-3">
            <button
              onClick={() => onNavigate("home")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-sky-500/30 transition hover:scale-[1.03] sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
            >
              <ArrowUp size={14} /> Back to Start
            </button>

            <button
              onClick={onOpenResume}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xl shadow-emerald-500/25 transition hover:scale-[1.03] sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
            >
              <Download size={14} /> Download Resume
            </button>
          </div>
        </ResponsiveScrollArea>

        {/* CENTER: Wide Open Stage For Close-Up Smiling Full-Body Ashis */}
        <div className="flex flex-col items-center justify-center lg:col-span-4">
          <div className="h-[225px] w-full sm:h-[250px] lg:h-[400px]" aria-hidden="true" />
        </div>

        {/* RIGHT: Signature & Direct Connect Capsules */}
        <ResponsiveScrollArea
          className={`pointer-events-auto max-h-[195px] overflow-y-auto border-l-2 border-white/40 pl-4 py-1.5 pr-1 sm:max-h-[240px] sm:pl-5 sm:py-4 lg:col-span-4 lg:max-h-[calc(100dvh-120px)] lg:pl-6 lg:pr-0 ${crispHalo}`}
        >
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest uppercase text-emerald-300 sm:text-xs">
            <Heart size={13} className="fill-emerald-300" /> Let&apos;s Connect
          </div>

          <h3 className="font-display mt-1.5 text-xl font-extrabold text-white sm:mt-2 sm:text-3xl">
            — {PROFILE.name}
          </h3>
          <div className="mt-1 text-xs font-semibold text-sky-200 sm:text-sm">
            {PROFILE.heroDesignation} · {PROFILE.location}
          </div>

          <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-100 sm:mt-4 sm:text-sm">
            &ldquo;Every Great Idea Starts With Imagination. Let&apos;s Build Something Extraordinary.&rdquo;
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold [text-shadow:none] sm:mt-6 sm:gap-3 sm:text-sm">
            <a
              href={`mailto:${PROFILE.email}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-white shadow-md transition hover:brightness-110"
            >
              <Mail size={15} /> Email Me
            </a>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 backdrop-blur-md transition ${
                isDayMode
                  ? "bg-white/88 text-slate-900 shadow hover:bg-white"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <LinkedInIcon size={15} /> LinkedIn
            </a>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 backdrop-blur-md transition ${
                isDayMode
                  ? "bg-white/88 text-slate-900 shadow hover:bg-white"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <GitHubIcon size={15} /> GitHub
            </a>
          </div>
        </ResponsiveScrollArea>
      </div>
    </section>
  );
}
