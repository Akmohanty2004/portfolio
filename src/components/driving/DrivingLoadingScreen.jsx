import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Car, Gauge } from "lucide-react";

const BOOT_STEPS = [
  "Building Open-World Terrain & Parkway...",
  "Warming Car Physics & Reflections...",
  "Ready to Drive!",
];

export function DrivingLoadingScreen({ ready, onDone }) {
  const [progress, setProgress] = useState(40);
  const onDoneRef = useRef(onDone);
  const completedRef = useRef(false);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finishOnce = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setProgress(100);
      setTimeout(() => onDoneRef.current?.(), 60);
    };

    if (ready) {
      finishOnce();
      return undefined;
    }

    const timer = setInterval(() => {
      setProgress((prev) => Math.min(92, prev + Math.max(4, (92 - prev) * 0.35)));
    }, 40);

    // Failsafe guarantee so loader never stalls even if WebGL warmup takes longer on slower GPUs
    const failsafe = setTimeout(finishOnce, 4500);

    return () => {
      clearInterval(timer);
      clearTimeout(failsafe);
    };
  }, [ready]);

  const stepIndex = Math.min(BOOT_STEPS.length - 1, Math.floor((progress / 100) * BOOT_STEPS.length));

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-[#07152e] to-slate-950 px-5 text-white"
    >
      <div className="w-full max-w-sm space-y-5 rounded-3xl border border-sky-500/25 bg-slate-900/85 p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-sky-500/30">
              <Car size={22} className="text-white" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-sky-300 uppercase">
                Open-World 3D
              </p>
              <h1 className="font-display text-base font-extrabold tracking-tight text-white sm:text-lg">
                ASHIS&apos;S MINI WORLD
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-cyan-300">
            <Gauge size={16} />
            <span>{Math.round(progress)}%</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400 transition-all duration-75"
              style={{ width: `${Math.round(progress)}%` }}
            />
          </div>
          <p className="font-mono text-xs text-slate-300">{BOOT_STEPS[stepIndex]}</p>
        </div>
      </div>
    </motion.div>
  );
}
