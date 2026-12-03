import { Briefcase, Calculator, Eye, Mail, MapPin } from "lucide-react";
import { INTERNSHIPS } from "../../constants/portfolioData";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";

function themeIcon(theme) {
  if (theme === "email") return <Mail size={18} />;
  if (theme === "calculator") return <Calculator size={18} />;
  if (theme === "vision") return <Eye size={18} />;
  return <Briefcase size={18} />;
}

export function ExperienceSection({ isDayMode, activeExpIdx = 0, onSelectExp }) {
  return (
    <section
      aria-label="Experience"
      className="pointer-events-none relative flex h-full w-full select-none items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Open Stage for 3D Career Workstations Mini-World + Quick Station Switcher */}
        <div className="lg:col-span-5">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Career Islands 360°">
            {INTERNSHIPS.map((exp, idx) => {
              const active = idx === activeExpIdx;
              return (
                <button
                  key={exp.id}
                  onClick={() => onSelectExp?.(idx)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                    active
                      ? "bg-sky-600 text-white shadow"
                      : isDayMode
                        ? "bg-white/85 text-slate-900 hover:bg-white [text-shadow:none]"
                        : "bg-slate-950/65 text-slate-200 hover:bg-slate-900"
                  }`}
                >
                  0{idx + 1} {exp.company.split(" ")[0]}
                </button>
              );
            })}
          </StageViewportSpacer>
        </div>

        {/* RIGHT: Zero-Fade Interactive Journey Timeline */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-185px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-7 lg:max-h-none lg:overflow-visible lg:py-4 lg:pr-0"
        >
          <div className="mb-3 sm:mb-4 [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                isDayMode ? "text-amber-300" : "text-sky-400"
              }`}
            >
              04 // My Journey
            </span>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-3xl">
              Internships &amp; Professional Experience
            </h2>
          </div>

          <div className="relative space-y-3 border-l-2 border-white/45 pl-4 sm:space-y-4 sm:pl-7">
            {INTERNSHIPS.map((exp, idx) => {
              const isSelected = idx === activeExpIdx;
              return (
                <div
                  key={exp.id}
                  onMouseEnter={() => onSelectExp?.(idx)}
                  onClick={() => onSelectExp?.(idx)}
                  className="relative cursor-pointer"
                >
                  <div
                    aria-hidden="true"
                    className={`absolute top-1.5 -left-[33px] h-4 w-4 rounded-full border-2 border-white shadow transition-transform sm:-left-[37px] ${
                      isSelected ? "scale-125" : ""
                    }`}
                    style={{ backgroundColor: exp.color }}
                  />

                  <GlassCard
                    isDayMode={isDayMode}
                    delay={idx * 0.06}
                    className="border-b border-white/20 pb-4 last:border-b-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: isDayMode ? "rgba(15,23,42,0.72)" : `${exp.color}25`,
                            color: exp.color,
                          }}
                        >
                          {themeIcon(exp.theme)}
                        </span>
                        <div>
                          <div
                            className="font-mono text-[10px] font-bold tracking-widest uppercase"
                            style={{ color: isDayMode ? "#fde68a" : exp.color }}
                          >
                            {exp.badge}
                          </div>
                          <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                            {exp.company}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-100">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} /> {exp.location}
                        </span>
                        {exp.duration && (
                          <span className="font-mono rounded-full bg-slate-950/65 px-3 py-0.5 text-xs font-bold text-sky-300 [text-shadow:none]">
                            {exp.duration}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-1.5 text-sm font-bold text-sky-200">{exp.position}</div>

                    <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-100 sm:text-sm">
                      {exp.description}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2.5">
                      {exp.tools.map((tool) => (
                        <span key={tool} className="font-mono text-[11px] font-semibold text-amber-200">
                          #{tool.replace(/\s+/g, "")}
                        </span>
                      ))}
                    </div>
                  </GlassCard>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
