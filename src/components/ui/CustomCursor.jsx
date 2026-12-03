import { useEffect, useState } from "react";

export function CustomCursor({ isDayMode, reducedMotion }) {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion || window.matchMedia("(pointer: coarse)").matches) {
      return;
    }
    const onMove = (e) => {
      setEnabled(true);
      setPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] hidden lg:block"
    >
      <div
        className="fixed h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform duration-150 ease-out"
        style={{
          left: pos.x,
          top: pos.y,
          borderColor: isDayMode ? "rgba(2, 132, 199, 0.55)" : "rgba(56, 189, 248, 0.65)",
        }}
      />
      <div
        className="fixed h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: pos.x,
          top: pos.y,
          backgroundColor: isDayMode ? "#0284c7" : "#38bdf8",
        }}
      />
    </div>
  );
}
