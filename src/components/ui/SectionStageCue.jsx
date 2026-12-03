import { MoveHorizontal } from "lucide-react";

/**
 * Open viewport window revealing the section's 3D Mini-World + a lightweight manual drag hint pill.
 */
export function StageViewportSpacer({ isDayMode, label, children }) {
  return (
    <div className="pointer-events-none flex h-20 flex-col justify-end sm:h-28 lg:h-[380px]">
      <div className="flex flex-wrap items-center justify-center gap-1.5 pb-0.5 sm:gap-2 sm:pb-1">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase backdrop-blur-md sm:px-3 sm:py-1 sm:text-[10px] ${
            isDayMode
              ? "bg-white/75 text-slate-800 ring-1 ring-white shadow-sm"
              : "bg-slate-950/60 text-sky-300 ring-1 ring-sky-400/25 shadow-md"
          }`}
        >
          <MoveHorizontal size={11} /> {label}
        </span>
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">{children}</div>
      </div>
    </div>
  );
}
