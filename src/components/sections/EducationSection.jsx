import { BookOpen, GraduationCap, MapPin } from "lucide-react";
import { EDUCATION } from "../../constants/portfolioData";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";

export function EducationSection({ isDayMode }) {
  return (
    <section
      aria-label="Education"
      className="pointer-events-none relative flex h-full w-full select-none items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Zero-Fade Open Education Details */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-185px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-7 lg:max-h-none lg:overflow-visible lg:py-4 lg:pr-0"
        >
          <GlassCard isDayMode={isDayMode} className="border-l-2 border-white/50 pl-4 sm:pl-8">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                isDayMode ? "text-amber-300" : "text-sky-400"
              }`}
            >
              03 // My Learning Journey
            </span>

            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-3 sm:mt-2 sm:gap-4">
              <h2 className="font-display text-2xl font-extrabold text-white sm:text-4xl">
                Education
              </h2>
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-display text-3xl font-extrabold sm:text-4xl ${
                    isDayMode ? "text-amber-300" : "text-sky-400"
                  }`}
                >
                  {EDUCATION.cgpa}
                </span>
                <span className="font-mono text-xs font-bold uppercase text-slate-200">CGPA</span>
              </div>
            </div>

            <div className="mt-3.5 border-t border-white/25 pt-3.5 sm:mt-6 sm:pt-5">
              <div className="flex items-start gap-3 sm:gap-3.5">
                <GraduationCap
                  size={24}
                  className={`mt-0.5 shrink-0 sm:mt-1 ${isDayMode ? "text-amber-300" : "text-sky-400"}`}
                />
                <div>
                  <div
                    className={`font-mono text-[11px] font-bold sm:text-xs ${
                      isDayMode ? "text-amber-200" : "text-sky-400"
                    }`}
                  >
                    {EDUCATION.duration}
                  </div>
                  <h3 className="font-display mt-0.5 text-lg font-bold text-white sm:text-2xl">
                    {EDUCATION.degree} — {EDUCATION.branch}
                  </h3>
                  <div className="mt-1 text-xs font-semibold text-sky-200 sm:text-sm">{EDUCATION.college}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-100">
                    <MapPin size={13} /> {EDUCATION.location}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 border-t border-white/20 pt-3.5 sm:mt-6 sm:grid-cols-2 sm:gap-2.5 sm:pt-5">
              {EDUCATION.highlights.map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs font-semibold text-slate-100 sm:text-sm">
                  <BookOpen
                    size={15}
                    className={`shrink-0 ${isDayMode ? "text-emerald-300" : "text-sky-400"}`}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* RIGHT: Open Stage for 3D Campus Observatory Mini-World */}
        <div className="lg:col-span-5">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Campus Observatory 360°" />
        </div>
      </div>
    </section>
  );
}
