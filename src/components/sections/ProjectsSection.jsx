import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Maximize2,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Server,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PROJECTS } from "../../constants/portfolioData";
import { GitHubIcon } from "../ui/SocialIcons";

const SHORT_NAMES = {
  "face-detection": "Face Detection",
  "object-detection": "Object Detection",
  "exam-management": "ExamHub",
  "gaming-website": "Gaming Site",
  "waste-management": "Bharat Fix",
};

function ProjectMedia({ project, isDayMode }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [failedUrls, setFailedUrls] = useState({});
  const [tilt, setTilt] = useState({ rx: 3, ry: -4, gx: 50, gy: 30 });

  const screenshots = project.images || [];
  const safeIdx = screenshots.length > 0 ? imgIdx % screenshots.length : 0;
  const activeUrl = screenshots.length > 0 ? screenshots[safeIdx] : null;
  const displayUrl = activeUrl && !failedUrls[activeUrl] ? activeUrl : project.artwork;

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1);
    setTilt({
      rx: (0.5 - ny) * 12,
      ry: (nx - 0.5) * 16,
      gx: nx * 100,
      gy: ny * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 3, ry: -4, gx: 50, gy: 30 });

  return (
    <div className="space-y-3">
      {/* Interactive 3D Perspective Display Stage */}
      <div
        onMouseMove={handlePointerMove}
        onMouseLeave={resetTilt}
        style={{ perspective: "1100px" }}
        className="relative py-1"
      >
        <div
          style={{
            transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            transformStyle: "preserve-3d",
            boxShadow: `0 22px 46px -14px ${project.color}66, 0 12px 26px -10px rgba(2,6,23,0.75)`,
          }}
          className="relative rounded-2xl bg-slate-950 p-1.5 ring-1 ring-white/25 transition-transform duration-200 ease-out"
        >
          {/* Neon Perimeter Specular Rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1px] -z-10 rounded-2xl opacity-75 blur-[2px]"
            style={{
              background: `linear-gradient(135deg, ${project.color}, #38bdf8, #a855f7)`,
            }}
          />

          <div className="relative h-48 overflow-hidden rounded-[14px] bg-slate-950 sm:h-56">
            <img
              src={displayUrl}
              alt={project.title}
              onError={() => {
                if (activeUrl) setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }));
              }}
              className="h-full w-full object-cover transition-transform duration-500"
            />

            {/* Dynamic 3D Specular Glass Glaze */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45 mix-blend-screen transition-opacity"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28), transparent 55%)`,
              }}
            />

            {screenshots.length > 1 && (
              <>
                <button
                  onClick={() => setImgIdx((i) => (i - 1 + screenshots.length) % screenshots.length)}
                  aria-label="Previous Screenshot"
                  style={{ transform: "translateZ(26px) translateY(-50%)" }}
                  className="absolute top-1/2 left-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-950/80 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-md transition hover:scale-110 hover:bg-sky-600"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setImgIdx((i) => (i + 1) % screenshots.length)}
                  aria-label="Next Screenshot"
                  style={{ transform: "translateZ(26px) translateY(-50%)" }}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-950/80 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-md transition hover:scale-110 hover:bg-sky-600"
                >
                  <ChevronRight size={16} />
                </button>
              </>
            )}

            <div
              style={{ transform: "translateZ(18px)" }}
              className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-slate-950/92 via-slate-950/35 to-transparent px-3.5 py-2.5"
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-widest uppercase ring-1 ring-white/15"
                style={{ color: project.color }}
              >
                <Layers size={10} /> {project.badge} · 3D PREVIEW
              </span>
              {screenshots.length > 0 && (
                <span className="rounded-full bg-slate-950/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white/90 ring-1 ring-white/15">
                  {safeIdx + 1} / {screenshots.length}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3D Floating Holodeck Projection Shadow & Pedestal Glow */}
        <div className="pointer-events-none mt-2 flex flex-col items-center">
          <div
            className="h-1 w-3/4 rounded-full opacity-85 blur-[1px]"
            style={{
              background: `linear-gradient(90deg, transparent, ${project.color}, transparent)`,
            }}
          />
          <div
            className="h-2 w-2/3 rounded-full opacity-35 blur-md"
            style={{ backgroundColor: project.color }}
          />
        </div>
      </div>

      {/* Interactive 3D Thumbnail Strip */}
      {screenshots.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2 pt-0.5">
          {screenshots.map((url, idx) => {
            const selected = idx === safeIdx;
            const thumbUrl = failedUrls[url] ? project.artwork : url;
            return (
              <button
                key={`${project.id}-thumb-${idx}`}
                onClick={() => setImgIdx(idx)}
                aria-label={`Screenshot ${idx + 1}`}
                style={{
                  borderColor: selected ? project.color : undefined,
                  boxShadow: selected ? `0 6px 16px -4px ${project.color}88` : undefined,
                }}
                className={`relative h-10 w-16 cursor-pointer overflow-hidden rounded-xl border-2 transition-all duration-200 ${
                  selected
                    ? "-translate-y-1 scale-105 opacity-100"
                    : isDayMode
                      ? "border-slate-300/80 opacity-65 hover:-translate-y-0.5 hover:opacity-100"
                      : "border-white/15 opacity-55 hover:-translate-y-0.5 hover:opacity-100"
                }`}
              >
                <img src={thumbUrl} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProjectsSection({
  isDayMode,
  isActive = false,
  activeProjectIdx,
  hoveredProjectIdx,
  modalOpen,
  projectControlRef,
  onSelectProject,
  onOpenProject,
  onCloseModal,
}) {
  const [autoOrbit, setAutoOrbit] = useState(false);
  const scrollAccumRef = useRef(0);
  const lastScrollStepRef = useRef(0);
  const panelTouchRef = useRef({ x: 0, y: 0 });
  const project = PROJECTS[activeProjectIdx] || PROJECTS[0];
  const hoveredProject =
    typeof hoveredProjectIdx === "number" ? PROJECTS[hoveredProjectIdx] : null;

  const spin3D = (deltaYaw) => {
    setAutoOrbit(false);
    if (!projectControlRef?.current) return;
    projectControlRef.current.targetYaw += deltaYaw;
  };

  const zoom3D = (deltaZoom) => {
    if (!projectControlRef?.current) return;
    const next = projectControlRef.current.targetZoom + deltaZoom;
    projectControlRef.current.targetZoom = Math.min(1.38, Math.max(0.72, next));
  };

  const reset3DAngle = () => {
    if (!projectControlRef?.current) return;
    projectControlRef.current.targetYaw = 0;
    projectControlRef.current.targetPitch = 0.04;
    projectControlRef.current.targetZoom = 1;
  };

  useEffect(() => {
    if (!autoOrbit || modalOpen) return undefined;
    const timer = setInterval(() => {
      onSelectProject((activeProjectIdx + 1) % PROJECTS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [autoOrbit, modalOpen, activeProjectIdx, onSelectProject]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onCloseModal?.();
      if (e.key === "ArrowRight") onSelectProject((activeProjectIdx + 1) % PROJECTS.length);
      if (e.key === "ArrowLeft")
        onSelectProject((activeProjectIdx - 1 + PROJECTS.length) % PROJECTS.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, activeProjectIdx, onSelectProject, onCloseModal]);

  // Right / Left trackpad scroll or Shift + Wheel smoothly rotates through the 3D Projects carousel
  useEffect(() => {
    if (!isActive) return undefined;
    const onHorizontalWheel = (e) => {
      const isHoriz = Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4;
      const isShiftWheel = e.shiftKey && Math.abs(e.deltaY) > 4;
      if (!isHoriz && !isShiftWheel) return;

      e.preventDefault();
      const delta = isHoriz ? e.deltaX : e.deltaY;
      scrollAccumRef.current += delta;

      const now = Date.now();
      if (Math.abs(scrollAccumRef.current) >= 24 && now - lastScrollStepRef.current >= 280) {
        const dir = scrollAccumRef.current > 0 ? 1 : -1;
        scrollAccumRef.current = 0;
        lastScrollStepRef.current = now;
        setAutoOrbit(false);
        onSelectProject((activeProjectIdx + dir + PROJECTS.length) % PROJECTS.length);
      }
    };

    window.addEventListener("wheel", onHorizontalWheel, { passive: false });
    return () => window.removeEventListener("wheel", onHorizontalWheel);
  }, [isActive, activeProjectIdx, onSelectProject]);

  const pillSurface = isDayMode
    ? "bg-white/85 text-slate-900 ring-1 ring-white shadow-lg backdrop-blur-xl"
    : "bg-slate-950/65 text-slate-100 ring-1 ring-sky-400/25 shadow-xl backdrop-blur-xl";

  return (
    <section
      aria-label="Featured Projects Gallery"
      className="pointer-events-none relative flex h-full w-full select-none flex-col justify-between px-5 pt-[74px] pb-14 sm:px-8 sm:pt-24 sm:pb-12 lg:px-12 lg:pb-5"
    >
      {/* Split Grid: Left half keeps the 3D Circle open & clickable; Right half slides in active Project details */}
      <div className="mx-auto grid h-full w-full max-w-[1320px] flex-1 grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (spans full width when centered, or 6 cols on left when inspecting right) */}
        <div
          className={`flex h-full flex-col justify-between transition-all duration-500 ${
            modalOpen ? "lg:col-span-6" : "lg:col-span-12"
          }`}
        >
          {/* Zero-Fade Borderless Header — Crisp Contrast Across Day & Night */}
          <div
            className={`flex flex-col [text-shadow:0_1px_3px_rgba(2,6,23,0.96),0_3px_14px_rgba(15,23,42,0.85)] ${
              modalOpen ? "items-start text-left" : "items-center text-center"
            }`}
          >
            <div className="px-4 py-1.5">
              <span
                className={`font-mono text-[10px] font-bold tracking-[0.2em] uppercase sm:text-[11px] ${
                  isDayMode ? "text-amber-300" : "text-sky-300"
                }`}
              >
                06 // 3D Project Exhibition
              </span>
              <h2 className="font-display mt-0.5 text-2xl font-extrabold text-white sm:text-3xl">
                Featured Projects Gallery
              </h2>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-100 sm:text-xs">
                <MousePointerClick size={14} className={isDayMode ? "text-amber-300" : "text-sky-400"} />
                {hoveredProject ? (
                  <span>
                    Hovering <strong>{hoveredProject.title}</strong> — click screen to view on right
                  </span>
                ) : modalOpen ? (
                  <span>Drag 360° or scroll ← → to switch · Click any screen</span>
                ) : (
                  <span>Drag 360° or scroll ← → to switch projects · Click any screen to view on right</span>
                )}
              </p>
            </div>
          </div>

          {/* Open Vertical Space Over the 3D Circle Stage */}
          <div className="min-h-[120px] flex-1 sm:min-h-[200px]" aria-hidden="true" />

          {/* Floating Bottom All-5 Project Pills & 3D Orbit Controls */}
          <div
            className={`pointer-events-auto flex flex-col gap-2.5 ${
              modalOpen ? "items-center lg:items-start" : "items-center"
            }`}
          >
            <div
              className={`flex flex-wrap gap-2 ${
                modalOpen ? "justify-center lg:justify-start" : "justify-center"
              }`}
            >
              {PROJECTS.map((p, idx) => {
                const active = idx === activeProjectIdx;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setAutoOrbit(false);
                      onOpenProject(idx);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? "scale-105 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white shadow-lg shadow-sky-500/30"
                        : pillSurface + " hover:scale-[1.03]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? "#ffffff" : p.color }}
                    />
                    <span className="font-mono text-[10px] opacity-80">0{idx + 1}</span>
                    <span>{SHORT_NAMES[p.id] || p.title.split(" (")[0]}</span>
                  </button>
                );
              })}
            </div>

            <div
              className={`flex flex-wrap items-center gap-2 text-xs font-bold ${
                modalOpen ? "justify-center lg:justify-start" : "justify-center"
              }`}
            >
              <button
                onClick={() => {
                  setAutoOrbit(false);
                  onSelectProject((activeProjectIdx - 1 + PROJECTS.length) % PROJECTS.length);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 transition hover:brightness-110 ${pillSurface}`}
              >
                <ChevronLeft size={14} /> Prev
              </button>

              {!modalOpen ? (
                <button
                  onClick={() => onOpenProject(activeProjectIdx)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-1.5 text-white shadow-md transition hover:brightness-110"
                >
                  Open 0{activeProjectIdx + 1}: {SHORT_NAMES[project.id] || project.title}
                </button>
              ) : (
                <button
                  onClick={onCloseModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-slate-700 to-slate-900 px-4 py-1.5 text-white shadow-md transition hover:brightness-110"
                >
                  <Maximize2 size={13} /> Center 3D Circle
                </button>
              )}

              <button
                onClick={() => {
                  setAutoOrbit(false);
                  onSelectProject((activeProjectIdx + 1) % PROJECTS.length);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 transition hover:brightness-110 ${pillSurface}`}
              >
                Next <ChevronRight size={14} />
              </button>

              {!modalOpen && (
                <button
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                    autoOrbit ? "bg-amber-500 text-white shadow-md" : pillSurface
                  }`}
                >
                  {autoOrbit ? <Pause size={13} /> : <Play size={13} />}
                  {autoOrbit ? "Pause 3D" : "Auto-Orbit"}
                </button>
              )}

              {/* Manual Free 3D Orbit, Zoom & Reset Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => spin3D(-0.75)}
                  aria-label="Spin 3D Model Left"
                  title="Spin 3D Left"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 transition hover:brightness-110 ${pillSurface}`}
                >
                  <RotateCcw size={13} /> Spin
                </button>
                <button
                  onClick={() => spin3D(0.75)}
                  aria-label="Spin 3D Model Right"
                  title="Spin 3D Right"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 transition hover:brightness-110 ${pillSurface}`}
                >
                  <RotateCw size={13} />
                </button>
                <button
                  onClick={() => zoom3D(-0.14)}
                  aria-label="Zoom Out 3D Model"
                  title="Zoom Out 3D Model"
                  className={`inline-flex cursor-pointer items-center rounded-full p-1.5 transition hover:brightness-110 ${pillSurface}`}
                >
                  <ZoomOut size={14} />
                </button>
                <button
                  onClick={() => zoom3D(0.14)}
                  aria-label="Zoom In 3D Model"
                  title="Zoom In 3D Model"
                  className={`inline-flex cursor-pointer items-center rounded-full p-1.5 transition hover:brightness-110 ${pillSurface}`}
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  onClick={reset3DAngle}
                  aria-label="Reset 3D Angle"
                  title="Reset 3D Angle"
                  className={`inline-flex cursor-pointer items-center rounded-full px-2.5 py-1.5 transition hover:brightness-110 ${pillSurface}`}
                >
                  Reset 3D
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Appears Only When a Project Is Clicked while 3D Circle Moves Left */}
        <AnimatePresence>
          {modalOpen && (
            <motion.div
              data-project-panel="true"
              data-lenis-prevent
              initial={{ opacity: 0, x: 42, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 36, scale: 0.96 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              onTouchStart={(e) => {
                if (e.touches?.[0]) {
                  panelTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }
              }}
              onTouchEnd={(e) => {
                const t = e.changedTouches?.[0];
                if (!t) return;
                const dx = t.clientX - panelTouchRef.current.x;
                const dy = t.clientY - panelTouchRef.current.y;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  setAutoOrbit(false);
                  onSelectProject(
                    (activeProjectIdx + (dx < 0 ? 1 : -1) + PROJECTS.length) % PROJECTS.length
                  );
                }
              }}
              style={{ perspective: "1400px" }}
              className="pointer-events-auto fixed inset-x-3 top-20 bottom-14 z-[70] flex select-text items-center justify-center lg:static lg:inset-auto lg:z-auto lg:col-span-6 lg:block"
            >
              <div
                style={{
                  boxShadow: isDayMode
                    ? `0 28px 64px -18px rgba(15,23,42,0.28), 0 0 0 1px rgba(255,255,255,0.9), inset 0 1px 0 rgba(255,255,255,0.95), 0 12px 30px -12px ${project.color}35`
                    : `0 30px 70px -15px rgba(2,6,23,0.9), 0 0 36px -12px ${project.color}40, inset 0 1px 0 rgba(255,255,255,0.16)`,
                  backgroundImage: `radial-gradient(circle at 86% 8%, ${project.color}22, transparent 48%)`,
                }}
                className={`relative max-h-full w-full overflow-y-auto rounded-3xl p-5 sm:p-6 lg:max-h-[calc(100vh-145px)] ${
                  isDayMode ? "glass-day text-slate-900" : "glass-night text-slate-50"
                }`}
              >
                {/* Accent Top 3D Chrome Light Strip */}
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{
                    background: `linear-gradient(90deg, ${project.color}, #38bdf8, #a855f7)`,
                  }}
                />

                {/* Panel Header */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-500/20 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{
                          backgroundColor: project.color,
                          boxShadow: `0 4px 12px -2px ${project.color}88`,
                        }}
                        className="rounded-full px-3 py-0.5 font-mono text-[10px] font-extrabold text-slate-950 uppercase"
                      >
                        {project.badge}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-bold tracking-widest uppercase ${
                          isDayMode ? "text-sky-700" : "text-sky-300"
                        }`}
                      >
                        {project.category}
                      </span>
                    </div>
                    <h3 className="font-display mt-1.5 text-xl font-extrabold sm:text-2xl">
                      {project.title}
                    </h3>
                  </div>

                  <button
                    onClick={onCloseModal}
                    aria-label="Center 3D View"
                    title="Center 3D View"
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
                      isDayMode
                        ? "bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
                        : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
                    }`}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Clicked Project Interactive 3D Display & Details */}
                <div className="mt-4 space-y-4">
                  <ProjectMedia key={project.id} project={project} isDayMode={isDayMode} />

                  <p
                    className={`text-xs leading-relaxed sm:text-sm ${
                      isDayMode ? "text-slate-700" : "text-slate-200"
                    }`}
                  >
                    {project.description}
                  </p>

                  {project.features && (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {project.features.map((feat) => (
                        <li
                          key={feat}
                          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-transform duration-200 hover:-translate-y-0.5 ${
                            isDayMode
                              ? "bg-white/80 text-slate-800 shadow-[0_4px_12px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-slate-200/80"
                              : "bg-slate-900/65 text-slate-100 shadow-[0_6px_14px_rgba(2,6,23,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/10"
                          }`}
                        >
                          <CheckCircle2
                            size={14}
                            className="mt-0.5 shrink-0"
                            style={{ color: isDayMode ? "#0284c7" : project.color }}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div>
                    <div
                      className={`font-mono mb-2 text-[10px] font-bold tracking-widest uppercase ${
                        isDayMode ? "text-slate-500" : "text-slate-400"
                      }`}
                    >
                      Technologies Used
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold transition-transform hover:-translate-y-0.5 ${
                            isDayMode
                              ? "bg-gradient-to-b from-white to-slate-100 text-sky-900 shadow-[0_3px_0_rgba(148,163,184,0.45),0_6px_12px_rgba(15,23,42,0.08)] ring-1 ring-slate-300/70"
                              : "bg-gradient-to-b from-slate-800/90 to-slate-950/90 text-sky-200 shadow-[0_3px_0_rgba(2,6,23,0.85),0_6px_12px_rgba(0,0,0,0.4)] ring-1 ring-white/15"
                          }`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: project.color,
                              boxShadow: `0 0 8px ${project.color}`,
                            }}
                          />
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Verified Deployment & GitHub Buttons */}
                  {(project.liveDemo ||
                    project.backendApi ||
                    project.githubFrontend ||
                    project.githubBackend) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {project.liveDemo && (
                        <a
                          href={project.liveDemo}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:brightness-110"
                        >
                          Live Demo <ExternalLink size={14} />
                        </a>
                      )}

                      {project.backendApi && (
                        <a
                          href={project.backendApi}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-sky-500/25 transition hover:-translate-y-0.5 hover:brightness-110"
                        >
                          <Server size={14} /> Backend API
                        </a>
                      )}

                      {project.githubFrontend && (
                        <a
                          href={project.githubFrontend}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ring-1 transition hover:-translate-y-0.5 ${
                            isDayMode
                              ? "bg-white text-slate-900 shadow ring-slate-900/15 hover:bg-slate-50"
                              : "bg-white/10 text-white ring-white/25 hover:bg-white/20"
                          }`}
                        >
                          <GitHubIcon size={14} /> GitHub Frontend
                        </a>
                      )}

                      {project.githubBackend && (
                        <a
                          href={project.githubBackend}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold ring-1 transition hover:-translate-y-0.5 ${
                            isDayMode
                              ? "bg-white text-slate-900 shadow ring-slate-900/15 hover:bg-slate-50"
                              : "bg-white/10 text-white ring-white/25 hover:bg-white/20"
                          }`}
                        >
                          <GitHubIcon size={14} /> GitHub Backend
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Floating 3D Control Footer Dock */}
                <div
                  className={`mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs font-bold ${
                    isDayMode
                      ? "bg-slate-100/90 shadow-inner ring-1 ring-slate-200/80"
                      : "bg-slate-900/80 shadow-inner ring-1 ring-white/10"
                  }`}
                >
                  <button
                    onClick={() =>
                      onSelectProject((activeProjectIdx - 1 + PROJECTS.length) % PROJECTS.length)
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition hover:bg-sky-500/15"
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>

                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-1.5">
                      {PROJECTS.map((p, idx) => (
                        <button
                          key={p.id}
                          onClick={() => onSelectProject(idx)}
                          aria-label={p.title}
                          style={
                            idx === activeProjectIdx
                              ? { backgroundColor: project.color }
                              : undefined
                          }
                          className={`h-2 cursor-pointer rounded-full transition-all ${
                            idx === activeProjectIdx
                              ? "w-6 shadow-sm"
                              : "w-2 bg-slate-400/50 hover:bg-sky-400"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[9px] tracking-wider opacity-60 uppercase">
                      Scroll / Swipe ← →
                    </span>
                  </div>

                  <button
                    onClick={() => onSelectProject((activeProjectIdx + 1) % PROJECTS.length)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 transition hover:bg-sky-500/15"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
