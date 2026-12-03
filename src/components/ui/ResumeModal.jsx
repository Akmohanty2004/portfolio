import { useEffect } from "react";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { PROFILE } from "../../constants/portfolioData";

export function ResumeModal({ isOpen, onClose, isDayMode }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ashis Kumar Mohanty Resume"
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex h-[min(88vh,840px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl ${
          isDayMode ? "glass-day text-slate-900" : "glass-night text-slate-50"
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${
            isDayMode ? "border-slate-900/10" : "border-sky-400/20"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white">
              <FileText size={18} />
            </div>
            <div>
              <div className="font-display text-sm font-bold">{PROFILE.name} — Resume</div>
              <div className="font-mono text-[11px] opacity-70">Ashis_Kumar_Mohanty.pdf</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={PROFILE.resumePdf}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                isDayMode
                  ? "border-slate-900/15 bg-white text-slate-800"
                  : "border-white/20 bg-white/10 text-white"
              }`}
            >
              <ExternalLink size={13} /> Open Tab
            </a>
            <a
              href={PROFILE.resumePdf}
              download={PROFILE.resumeFileName}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-1.5 text-xs font-bold text-white"
            >
              <Download size={13} /> Download PDF
            </a>
            <button
              onClick={onClose}
              aria-label="Close Resume Modal"
              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
                isDayMode ? "bg-slate-900/10 text-slate-900" : "bg-white/10 text-white"
              }`}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-950">
          <iframe
            src={`${PROFILE.resumePdf}#view=FitH`}
            title="Ashis Kumar Mohanty Resume PDF"
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
