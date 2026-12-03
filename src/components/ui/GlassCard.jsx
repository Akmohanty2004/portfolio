/**
 * Open borderless floating container — immediate steady visibility driven smoothly by parent scroll envelope.
 */
export function GlassCard({
  children,
  isDayMode,
  className = "",
  style,
}) {
  return (
    <div
      style={style}
      className={`transition-colors duration-700 ${
        isDayMode
          ? "text-white [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)]"
          : "text-slate-50 [text-shadow:0_2px_14px_rgba(2,6,23,0.98)]"
      } ${className}`}
    >
      {children}
    </div>
  );
}
