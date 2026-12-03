import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { PROFILE } from "../../constants/portfolioData";

const BOOT_PHASES = [
  "Igniting Starfield & Natural Worlds...",
  "Preparing Ashis 3D Traveler...",
  "Assembling 8 Interactive Mini-Worlds...",
  "Ready to Enter Universe",
];

export function LoaderScreen() {
  const [visible, setVisible] = useState(true);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1750;
    let rafId = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 2.2);
      setPercent(Math.round(eased * 100));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    const timer = setTimeout(() => setVisible(false), 1900);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, []);

  const phaseIdx = Math.min(3, Math.floor((percent / 100) * 3.5));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.06,
            transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#020512] px-6 text-center text-white"
        >
          {/* Deep Space Nebula Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.2),rgba(99,102,241,0.12)_38%,rgba(2,5,18,0.98)_72%)]"
          />

          {/* Interactive 3D Gyroscope Portal Emblem */}
          <div
            className="relative mb-7 flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52"
            style={{ perspective: "900px" }}
          >
            {/* Outer 3D Orbit Ring 1 */}
            <motion.div
              animate={{ rotateZ: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-2 border-cyan-400/70 shadow-[0_0_28px_rgba(56,189,248,0.45)]"
              style={{ transform: "rotateX(68deg) rotateY(16deg)" }}
            >
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9]" />
            </motion.div>

            {/* Middle 3D Orbit Ring 2 */}
            <motion.div
              animate={{ rotateZ: -360 }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
              className="absolute inset-3 rounded-full border-2 border-indigo-400/75 shadow-[0_0_24px_rgba(129,140,248,0.45)]"
              style={{ transform: "rotateX(55deg) rotateY(-48deg)" }}
            >
              <span className="absolute top-1/2 -right-1.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-purple-300 shadow-[0_0_10px_#d8b4fe]" />
            </motion.div>

            {/* Inner Horizontal Telemetry Ring */}
            <motion.div
              animate={{ rotateZ: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              className="absolute inset-6 rounded-full border border-emerald-400/60"
              style={{ transform: "rotateX(75deg)" }}
            />

            {/* Floating Center Portrait Core */}
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-600 p-1 shadow-[0_0_40px_rgba(56,189,248,0.55)]"
            >
              <img
                src={PROFILE.photo}
                alt={PROFILE.name}
                className="h-full w-full rounded-full object-cover object-[center_18%]"
              />
            </motion.div>
          </div>

          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="relative z-10 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.22em] text-cyan-300 uppercase"
          >
            <Sparkles size={13} /> Welcome To The Universe Of
          </motion.div>

          <motion.h1
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.22 }}
            className="font-display relative z-10 mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
          >
            {PROFILE.name}
          </motion.h1>

          <div className="relative z-10 mt-1.5 font-mono text-xs text-sky-300/90">
            {BOOT_PHASES[phaseIdx]}
          </div>

          {/* 3D Progress Gauge & Counter */}
          <div className="relative z-10 mt-5 w-64 sm:w-72">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90 p-0.5 ring-1 ring-sky-400/25">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-purple-500 shadow-[0_0_12px_rgba(56,189,248,0.8)] transition-all duration-75"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[11px] font-bold text-slate-300">
              <span>{PROFILE.brandShort} // 3D ENGINE</span>
              <span className="text-cyan-300">{percent}%</span>
            </div>
          </div>

          <button
            onClick={() => setVisible(false)}
            className="relative z-10 mt-6 cursor-pointer rounded-full bg-white/10 px-4 py-1.5 font-mono text-[11px] font-bold text-slate-200 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"
          >
            Enter Directly →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
