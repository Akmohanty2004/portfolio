import { Download, Eye, Globe } from "lucide-react";
import { CERTIFICATIONS, PROFILE } from "../../constants/portfolioData";
import { GlassCard } from "../ui/GlassCard";
import { StageViewportSpacer } from "../ui/SectionStageCue";

export function CertificationsSection({ isDayMode, onHoverCert, onOpenResume }) {
  return (
    <section
      aria-label="Certifications and Resume"
      className="pointer-events-none relative flex h-full w-full select-none items-start overflow-y-auto px-4 pt-[74px] pb-20 sm:px-6 sm:pt-20 lg:items-center lg:overflow-visible lg:px-8 lg:pb-6"
    >
      <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 items-center gap-3 sm:gap-5 lg:my-auto lg:grid-cols-12 lg:gap-8">
        {/* LEFT: Zero-Fade Open Certifications & Resume */}
        <div
          data-lenis-prevent
          className="pointer-events-auto max-h-[calc(100dvh-185px)] overflow-y-auto overscroll-contain py-1 pr-1 select-text sm:py-3 lg:col-span-6 lg:max-h-none lg:overflow-visible lg:py-4 lg:pr-0 [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]"
        >
          <div className="mb-3 sm:mb-6">
            <span
              className={`font-mono text-[10px] font-bold tracking-widest uppercase sm:text-[11px] ${
                isDayMode ? "text-amber-300" : "text-sky-400"
              }`}
            >
              07 // Achievements &amp; Languages
            </span>
            <h2 className="font-display mt-0.5 text-2xl font-extrabold text-white sm:mt-1 sm:text-4xl">
              Certifications &amp; Official Resume
            </h2>
          </div>

          <div className="space-y-3 border-y border-white/25 py-3.5 sm:space-y-5 sm:py-6">
            {CERTIFICATIONS.map((cert, idx) => (
              <div
                key={cert.title}
                onMouseEnter={() => onHoverCert?.(idx)}
                onMouseLeave={() => onHoverCert?.(null)}
              >
                <GlassCard
                  isDayMode={isDayMode}
                  delay={idx * 0.06}
                  className="cursor-default border-l-2 pl-4 transition-transform hover:translate-x-1"
                  style={{ borderColor: cert.color }}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{cert.icon}</span>
                    <span
                      className="font-mono text-[10px] font-bold tracking-widest uppercase"
                      style={{ color: isDayMode ? "#fde68a" : cert.color }}
                    >
                      {cert.badge}
                    </span>
                  </div>
                  <h3 className="font-display mt-0.5 text-lg font-bold text-white">{cert.title}</h3>
                  <p className="text-sm font-medium text-slate-100">{cert.issuer}</p>
                </GlassCard>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col justify-between gap-3 sm:mt-7 sm:flex-row sm:items-center sm:gap-5">
            <div>
              <div
                className={`flex items-center gap-2 font-mono text-xs font-bold tracking-wider uppercase ${
                  isDayMode ? "text-amber-300" : "text-sky-400"
                }`}
              >
                <Globe size={15} /> Languages Known
              </div>
              <div className="mt-1.5 flex flex-wrap gap-3 text-base font-bold text-white">
                {PROFILE.languages.map((lang) => (
                  <span key={lang}>{lang}</span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 [text-shadow:none]">
              <button
                onClick={onOpenResume}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
              >
                <Eye size={15} /> View PDF
              </button>
              <a
                href={PROFILE.resumePdf}
                download={PROFILE.resumeFileName}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
              >
                <Download size={15} /> Download CV
              </a>
            </div>
          </div>
        </div>

        {/* RIGHT: Open Stage for 3D Trophy & Certificate Hall Mini-World */}
        <div className="lg:col-span-6">
          <StageViewportSpacer isDayMode={isDayMode} label="Drag 3D Trophy Hall 360°" />
        </div>
      </div>
    </section>
  );
}
