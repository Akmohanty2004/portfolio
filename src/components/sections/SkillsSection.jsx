import { useState } from "react";
import { SKILLS, SKILL_CATEGORIES } from "../../constants/skills";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";
import { SvgIcon } from "../ui/SvgIcon";

export function SkillsSection({ isDayMode, onHoverSkill }) {
  const [hoveredSkill, setHoveredSkill] = useState(null);

  return (
    <section
      aria-label="Technical Skills"
      className="pointer-events-none relative flex h-full w-full select-none items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Zero-Fade Open Skills Showcase */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-185px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-7 lg:max-h-none lg:overflow-visible lg:pr-0"
        >
          <div className="mb-2.5 sm:mb-3.5 [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                isDayMode ? "text-amber-300" : "text-sky-400"
              }`}
            >
              05 // My Technical Galaxy
            </span>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-white sm:text-3xl">
              Technical Skills
            </h2>
            <p className="mt-1 text-[11px] font-medium text-slate-100 sm:text-sm">
              Hover over any technology to energize the 3D Technical Galaxy core, or drag the galaxy on the right.
            </p>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {SKILL_CATEGORIES.map((cat, idx) => {
              const items = SKILLS.filter((s) => s.group === cat.id);
              return (
                <GlassCard
                  key={cat.id}
                  isDayMode={isDayMode}
                  delay={idx * 0.04}
                  className="border-b border-white/25 pb-2.5 last:border-b-0 sm:pb-3"
                >
                  <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 sm:mb-2">
                    <h3 className="font-display text-sm font-bold text-white sm:text-base">{cat.id}</h3>
                    <span className="text-[11px] font-medium text-sky-200 sm:text-xs">{cat.desc}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 [text-shadow:none] sm:gap-2.5">
                    {items.map((sk) => {
                      const active = hoveredSkill === sk.name;
                      return (
                        <div
                          key={sk.name}
                          onMouseEnter={() => {
                            setHoveredSkill(sk.name);
                            onHoverSkill?.(sk.color);
                          }}
                          onMouseLeave={() => {
                            setHoveredSkill(null);
                            onHoverSkill?.("#38bdf8");
                          }}
                          className="flex cursor-default items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-md transition-all duration-200 sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
                          style={{
                            backgroundColor: active
                              ? `${sk.color}38`
                              : isDayMode
                                ? "rgba(255, 255, 255, 0.88)"
                                : "rgba(15, 23, 42, 0.68)",
                            color: isDayMode && !active ? "#0f172a" : "#f8fafc",
                            boxShadow: active ? `0 0 22px ${sk.color}65` : "0 4px 12px rgba(2,6,23,0.18)",
                            transform: active ? "translateY(-3px) scale(1.06)" : "none",
                          }}
                        >
                          <SvgIcon svg={sk.svg} size={20} />
                          <span>{sk.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Open Stage for 3D Technical Galaxy Mini-World */}
        <div className="lg:col-span-5">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Tech Galaxy 360°" />
        </div>
      </div>
    </section>
  );
}
