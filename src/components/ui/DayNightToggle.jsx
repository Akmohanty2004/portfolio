import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export function DayNightToggle({ isDayMode, onToggle }) {
  return (
    <button
      onClick={onToggle}
      aria-label={isDayMode ? "Switch to Night Space Mode" : "Switch to Day Natural World"}
      title={isDayMode ? "Switch to Night Space World" : "Switch to Day Natural World"}
      className="relative flex h-9 w-[72px] cursor-pointer items-center rounded-full p-1 transition-all duration-1000 ease-in-out"
      style={{
        background: isDayMode
          ? "linear-gradient(135deg, #38bdf8, #0284c7)"
          : "linear-gradient(135deg, #0f172a, #312e81)",
        border: isDayMode
          ? "1px solid rgba(255,255,255,0.65)"
          : "1px solid rgba(56,189,248,0.4)",
      }}
    >
      {/* Decorative Stars / Clouds */}
      <span
        className="pointer-events-none absolute right-2 text-[10px] transition-opacity duration-300"
        style={{ opacity: isDayMode ? 0 : 0.85 }}
      >
        ✦
      </span>
      <span
        className="pointer-events-none absolute left-2 text-[10px] text-white transition-opacity duration-300"
        style={{ opacity: isDayMode ? 0.9 : 0 }}
      >
        ☁
      </span>

      <motion.span
        layout
        transition={{ type: "spring", stiffness: 450, damping: 28 }}
        className="flex h-7 w-7 items-center justify-center rounded-full shadow-md"
        style={{
          marginLeft: isDayMode ? "auto" : 0,
          background: isDayMode ? "#fef08a" : "#1e1b4b",
          color: isDayMode ? "#b45309" : "#38bdf8",
        }}
      >
        {isDayMode ? <Sun size={14} /> : <Moon size={14} />}
      </motion.span>
    </button>
  );
}
