import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

const loadDrivingWorld = () => import("./pages/DrivingWorldPage");
const DrivingWorldPage = lazy(loadDrivingWorld);
import { ChevronDown, ChevronUp, Sparkles, Square } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

import { NAV_SECTIONS, PROJECTS } from "./constants/portfolioData";
import { getNearestSectionIndex } from "./constants/scrollChapters";
import { UniverseCanvas } from "./components/three/UniverseCanvas";
import { Navbar } from "./components/ui/Navbar";
import { LoaderScreen } from "./components/ui/LoaderScreen";
import { CustomCursor } from "./components/ui/CustomCursor";
import { ResumeModal } from "./components/ui/ResumeModal";
import { HeroSection } from "./components/sections/HeroSection";
import { AboutSection } from "./components/sections/AboutSection";
import { EducationSection } from "./components/sections/EducationSection";
import { ExperienceSection } from "./components/sections/ExperienceSection";
import { SkillsSection } from "./components/sections/SkillsSection";
import { ProjectsSection } from "./components/sections/ProjectsSection";
import { CertificationsSection } from "./components/sections/CertificationsSection";
import { ContactSection } from "./components/sections/ContactSection";
import { ThankYouSection } from "./components/sections/ThankYouSection";
import "./styles/globals.css";

gsap.registerPlugin(ScrollTrigger);

const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

// Storyboard timeline for Play Full 3D Tour (start-to-finish showcase of every section & project)
const TOUR_STOPS = [
  { start: 0.0, holdEnd: 2.0, moveEnd: 3.8, frac: 0 / 8, label: "01 / 09 · Home Universe" },
  { start: 3.8, holdEnd: 6.2, moveEnd: 8.0, frac: 1 / 8, label: "02 / 09 · About Studio" },
  { start: 8.0, holdEnd: 10.4, moveEnd: 12.2, frac: 2 / 8, label: "03 / 09 · B.Tech CSE Observatory" },
  { start: 12.2, holdEnd: 16.0, moveEnd: 17.8, frac: 3 / 8, label: "04 / 09 · 3 Tech Internships" },
  { start: 17.8, holdEnd: 20.8, moveEnd: 22.6, frac: 4 / 8, label: "05 / 09 · Technical Galaxy" },
  { start: 22.6, holdEnd: 31.6, moveEnd: 33.4, frac: 5 / 8, label: "06 / 09 · 3D All-5 Projects" },
  { start: 33.4, holdEnd: 36.6, moveEnd: 38.4, frac: 6 / 8, label: "07 / 09 · Certifications & CV" },
  { start: 38.4, holdEnd: 40.8, moveEnd: 43.2, frac: 7 / 8, label: "08 / 09 · Connect With Me" },
  { start: 43.2, holdEnd: 46.2, moveEnd: 46.2, frac: 8 / 8, label: "09 / 09 · Namaskar Thank You" },
];
const TOUR_TOTAL_SEC = 46.2;

function evaluateTourFrame(sec) {
  for (let i = 0; i < TOUR_STOPS.length; i++) {
    const cur = TOUR_STOPS[i];
    const next = TOUR_STOPS[i + 1];
    if (sec <= cur.holdEnd || !next) {
      return {
        frac: cur.frac,
        label: cur.label,
        stopIdx: i,
        holdTime: Math.max(0, sec - cur.start),
      };
    }
    if (sec <= cur.moveEnd) {
      const m = (sec - cur.holdEnd) / (cur.moveEnd - cur.holdEnd);
      const eased = m * m * (3 - 2 * m);
      return {
        frac: cur.frac + (next.frac - cur.frac) * eased,
        label: `Traveling → ${next.label}`,
        stopIdx: -1,
        holdTime: 0,
      };
    }
  }
  return { frac: 1, label: TOUR_STOPS[TOUR_STOPS.length - 1].label, stopIdx: 8, holdTime: 0 };
}

function PortfolioHome({ onEnterDrivingWorld, onPreloadDrivingWorld }) {
  const [isDayMode, setIsDayMode] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState("home");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [hoveredProjectIdx, setHoveredProjectIdx] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [hoveredSkillColor, setHoveredSkillColor] = useState("#38bdf8");
  const [activeExpIdx, setActiveExpIdx] = useState(0);
  const [hoveredCertIdx, setHoveredCertIdx] = useState(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourLabel, setTourLabel] = useState("");
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  const mainRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const projectControlRef = useRef({ targetYaw: 0, targetPitch: 0.04, targetZoom: 1 });
  const worldControlRef = useRef({
    about: 0,
    education: 0,
    experience: 0,
    skills: 0,
    certifications: 0,
    contact: 0,
  });
  const lenisRef = useRef(null);
  const tourRafRef = useRef(0);

  const stopTour = useCallback(() => {
    if (tourRafRef.current) {
      cancelAnimationFrame(tourRafRef.current);
      tourRafRef.current = 0;
    }
    setTourActive(false);
    setTourLabel("");
    setHoveredCertIdx(null);
    lenisRef.current?.start();
  }, []);

  const startTour = useCallback(() => {
    stopTour();
    setProjectModalOpen(false);
    setResumeOpen(false);
    setActiveExpIdx(0);
    setActiveProjectIdx(0);
    setTourActive(true);
    lenisRef.current?.stop();

    const startTime = performance.now();
    let prevTime = startTime;

    const tick = (now) => {
      const elapsedSec = (now - startTime) / 1000;
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const { frac, label, stopIdx, holdTime } = evaluateTourFrame(elapsedSec);
      window.scrollTo(0, frac * maxScroll);
      ScrollTrigger.update();

      // Spotlight sub-items inside each section during the tour
      if (stopIdx === 1) worldControlRef.current.about += dt * 0.45;
      if (stopIdx === 2) worldControlRef.current.education += dt * 0.45;
      if (stopIdx === 3) {
        setActiveExpIdx(Math.min(2, Math.floor(holdTime / 1.25)));
      }
      if (stopIdx === 4) {
        const skillCols = ["#38bdf8", "#a855f7", "#10b981", "#f59e0b"];
        setHoveredSkillColor(skillCols[Math.floor(holdTime / 0.75) % skillCols.length]);
        worldControlRef.current.skills += dt * 0.45;
      }
      if (stopIdx === 5) {
        const projStep = Math.min(PROJECTS.length - 1, Math.floor(holdTime / 1.8));
        setActiveProjectIdx(projStep);
        setTourLabel(
          `06 / 09 · Project 0${projStep + 1}/0${PROJECTS.length}: ${PROJECTS[projStep].title}`
        );
      } else {
        setTourLabel(label);
      }
      if (stopIdx === 6) {
        setHoveredCertIdx(Math.min(2, Math.floor(holdTime / 1.0)));
      } else {
        setHoveredCertIdx(null);
      }
      if (stopIdx === 7) worldControlRef.current.contact += dt * 0.45;

      if (elapsedSec < TOUR_TOTAL_SEC) {
        tourRafRef.current = requestAnimationFrame(tick);
      } else {
        stopTour();
      }
    };

    tourRafRef.current = requestAnimationFrame(tick);
  }, [stopTour]);

  const handleSelectProject = useCallback((idx) => {
    projectControlRef.current.targetYaw = 0;
    setActiveProjectIdx(idx);
  }, []);

  const handleOpenProject = useCallback((idx) => {
    projectControlRef.current.targetYaw = 0;
    projectControlRef.current.targetPitch = 0.04;
    setActiveProjectIdx(idx);
    setProjectModalOpen(true);
  }, []);

  useEffect(() => {
    document.body.style.transition = "background-color 2.2s ease, color 1.6s ease";
    document.body.style.backgroundColor = isDayMode ? "#7dd3fc" : "#030614";
    document.body.style.color = isDayMode ? "#0f172a" : "#f8fafc";
  }, [isDayMode]);

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Cancel auto-tour gracefully if the user manually scrolls or touches the screen
  useEffect(() => {
    if (!tourActive) return undefined;
    const cancelOnUserScroll = () => stopTour();
    window.addEventListener("wheel", cancelOnUserScroll, { passive: true });
    window.addEventListener("touchstart", cancelOnUserScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", cancelOnUserScroll);
      window.removeEventListener("touchstart", cancelOnUserScroll);
    };
  }, [tourActive, stopTour]);

  useEffect(() => {
    let lenis = null;
    let rafCallback = null;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      rafCallback = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: mainRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.2,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;
          setScrollProgress(p);
          const nearestIdx = getNearestSectionIndex(p, NAV_SECTIONS.length);
          const nextId = NAV_SECTIONS[nearestIdx]?.id || "home";
          setActiveSectionId((prev) => {
            if (prev === "projects" && nextId !== "projects") {
              setProjectModalOpen(false);
            }
            return nextId;
          });
        },
      });
    }, mainRef);

    const onChainScroll = (ev) => {
      const { deltaY = 0, immediate = false } = ev.detail || {};
      if (!deltaY) return;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (lenisRef.current) {
        const baseScroll =
          typeof lenisRef.current.targetScroll === "number"
            ? lenisRef.current.targetScroll
            : window.scrollY;
        const nextScroll = Math.min(maxScroll, Math.max(0, baseScroll + deltaY));
        lenisRef.current.scrollTo(nextScroll, { immediate });
      } else {
        window.scrollBy({ top: deltaY, behavior: "auto" });
      }
    };
    window.addEventListener("portfolio-chain-scroll", onChainScroll);

    return () => {
      window.removeEventListener("portfolio-chain-scroll", onChainScroll);
      ctx.revert();
      if (tourRafRef.current) cancelAnimationFrame(tourRafRef.current);
      if (rafCallback) gsap.ticker.remove(rafCallback);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [reducedMotion]);

  const navigateToSection = useCallback(
    (id) => {
      stopTour();
      setProjectModalOpen(false);
      const el = document.getElementById(id);
      if (!el) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(el, { duration: 1.1 });
      } else {
        el.scrollIntoView({ behavior: "smooth" });
      }
    },
    [stopTour]
  );

  const currentSectionIdx = Math.max(
    0,
    NAV_SECTIONS.findIndex((s) => s.id === activeSectionId)
  );

  const stepChapter = (delta) => {
    const next = Math.min(NAV_SECTIONS.length - 1, Math.max(0, currentSectionIdx + delta));
    navigateToSection(NAV_SECTIONS[next].id);
  };

  const sectionU = scrollProgress * (NAV_SECTIONS.length - 1);

  const chapterComponents = [
    {
      id: "home",
      el: (
        <HeroSection
          isDayMode={isDayMode}
          tourActive={tourActive}
          onStartTour={startTour}
          onStopTour={stopTour}
          onNavigate={navigateToSection}
          onOpenResume={() => setResumeOpen(true)}
        />
      ),
    },
    {
      id: "about",
      el: <AboutSection isDayMode={isDayMode} onNavigate={navigateToSection} />,
    },
    {
      id: "education",
      el: <EducationSection isDayMode={isDayMode} />,
    },
    {
      id: "experience",
      el: (
        <ExperienceSection
          isDayMode={isDayMode}
          activeExpIdx={activeExpIdx}
          onSelectExp={setActiveExpIdx}
        />
      ),
    },
    {
      id: "skills",
      el: <SkillsSection isDayMode={isDayMode} onHoverSkill={setHoveredSkillColor} />,
    },
    {
      id: "projects",
      el: (
        <ProjectsSection
          isDayMode={isDayMode}
          isActive={activeSectionId === "projects"}
          activeProjectIdx={activeProjectIdx}
          hoveredProjectIdx={hoveredProjectIdx}
          modalOpen={projectModalOpen}
          projectControlRef={projectControlRef}
          onSelectProject={handleSelectProject}
          onOpenProject={handleOpenProject}
          onCloseModal={() => setProjectModalOpen(false)}
        />
      ),
    },
    {
      id: "certifications",
      el: (
        <CertificationsSection
          isDayMode={isDayMode}
          onHoverCert={setHoveredCertIdx}
          onOpenResume={() => setResumeOpen(true)}
        />
      ),
    },
    {
      id: "contact",
      el: (
        <ContactSection
          isDayMode={isDayMode}
          onNavigate={navigateToSection}
          onOpenResume={() => setResumeOpen(true)}
        />
      ),
    },
    {
      id: "thankyou",
      el: (
        <ThankYouSection
          isDayMode={isDayMode}
          onNavigate={navigateToSection}
          onOpenResume={() => setResumeOpen(true)}
        />
      ),
    },
  ];

  return (
    <div
      className={isDayMode ? "day-mode" : "night-mode"}
      style={{
        minHeight: "100vh",
        position: "relative",
        color: isDayMode ? "#0f172a" : "#f8fafc",
      }}
    >
      <LoaderScreen />
      <CustomCursor isDayMode={isDayMode} reducedMotion={reducedMotion} />

      <UniverseCanvas
        isDayMode={isDayMode}
        scrollProgressRef={scrollProgressRef}
        pointerRef={pointerRef}
        activeProjectIdx={activeProjectIdx}
        hoveredProjectIdx={hoveredProjectIdx}
        onHoverProject={setHoveredProjectIdx}
        onOpenProject={handleOpenProject}
        projectControlRef={projectControlRef}
        worldControlRef={worldControlRef}
        projectModalOpen={projectModalOpen}
        hoveredSkillColor={hoveredSkillColor}
        activeExpIdx={activeExpIdx}
        hoveredCertIdx={hoveredCertIdx}
        reducedMotion={reducedMotion}
      />

      <Navbar
        isDayMode={isDayMode}
        onToggleTheme={() => setIsDayMode((d) => !d)}
        activeSectionId={activeSectionId}
        scrollProgress={scrollProgress}
        tourActive={tourActive}
        onStartTour={startTour}
        onStopTour={stopTour}
        onNavigate={navigateToSection}
        onOpenResume={() => setResumeOpen(true)}
        onEnterDrivingWorld={onEnterDrivingWorld}
        onPreloadDrivingWorld={onPreloadDrivingWorld}
      />

      {/* 9 Full-Screen Scroll Anchors Driving Continuous 3D Motion (900vh) */}
      <main ref={mainRef} className="relative z-0">
        {NAV_SECTIONS.map((sec) => (
          <div
            key={sec.id}
            id={sec.id}
            data-scroll-section={sec.id}
            className="h-screen w-full"
            aria-hidden="true"
          />
        ))}
      </main>

      {/* Pinned 100vh Stage With Continuous Scroll-Driven Soft Fade & Glide */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {chapterComponents.map((chap, idx) => {
          const dist = Math.abs(sectionU - idx);
          if (dist >= 0.72) return null;
          const alpha = dist <= 0.16 ? 1 : 1 - smoothstep(0.16, 0.68, dist);
          const offsetY = (idx - sectionU) * 32;
          const scale = 1 - dist * 0.032;
          const isFocal = dist < 0.35;

          return (
            <div
              key={chap.id}
              style={{
                opacity: alpha,
                transform: `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
              }}
              className={`pointer-events-none absolute inset-0 h-full w-full will-change-[opacity,transform] ${
                isFocal ? "" : "[&_*]:!pointer-events-none"
              }`}
            >
              {chap.el}
            </div>
          );
        })}
      </div>

      {/* Live Guided Tour Status Pill */}
      {tourActive && (
        <div
          className={`fixed bottom-2.5 left-3 z-40 flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] font-bold backdrop-blur-xl transition sm:bottom-6 sm:left-6 sm:gap-3 sm:px-4 sm:py-2 sm:text-xs ${
            isDayMode
              ? "bg-white/90 text-slate-900 ring-1 ring-white shadow-xl"
              : "bg-slate-950/85 text-cyan-300 ring-1 ring-cyan-400/40 shadow-2xl"
          }`}
        >
          <Sparkles size={13} className="animate-pulse text-amber-400" />
          <span className="max-w-[140px] truncate sm:max-w-xs">{tourLabel || "Auto-Tour Running"}</span>
          <button
            onClick={stopTour}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-rose-600 sm:px-2.5 sm:text-[11px]"
          >
            <Square size={10} /> Stop
          </button>
        </div>
      )}

      {/* Quick Chapter Stepper Badge (Bottom Right) */}
      <div
        className={`fixed right-3 bottom-2.5 z-30 flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] font-bold backdrop-blur-xl transition sm:right-6 sm:bottom-6 sm:gap-1.5 sm:px-2.5 sm:py-1.5 sm:text-[11px] ${
          isDayMode
            ? "bg-white/80 text-slate-900 ring-1 ring-white shadow-lg"
            : "bg-slate-950/70 text-slate-100 ring-1 ring-sky-400/25 shadow-xl"
        }`}
      >
        <button
          onClick={() => stepChapter(-1)}
          disabled={currentSectionIdx === 0}
          aria-label="Previous Section"
          className="cursor-pointer rounded-full p-1 transition hover:bg-sky-500/20 disabled:cursor-default disabled:opacity-30"
        >
          <ChevronUp size={15} />
        </button>
        <span className="px-1">
          0{currentSectionIdx + 1}/0{NAV_SECTIONS.length}
        </span>
        <button
          onClick={() => stepChapter(1)}
          disabled={currentSectionIdx === NAV_SECTIONS.length - 1}
          aria-label="Next Section"
          className="cursor-pointer rounded-full p-1 transition hover:bg-sky-500/20 disabled:cursor-default disabled:opacity-30"
        >
          <ChevronDown size={15} />
        </button>
      </div>

      <ResumeModal
        isOpen={resumeOpen}
        onClose={() => setResumeOpen(false)}
        isDayMode={isDayMode}
      />
    </div>
  );
}

function isDrivingWorldUrl() {
  if (typeof window === "undefined") return false;
  return (
    window.location.pathname.startsWith("/3d-world") ||
    window.location.hash === "#/3d-world"
  );
}

export default function App() {
  const [inDrivingWorld, setInDrivingWorld] = useState(isDrivingWorldUrl);

  useEffect(() => {
    const syncRoute = () => setInDrivingWorld(isDrivingWorldUrl());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  const enterDrivingWorld = useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", "/3d-world");
      window.scrollTo(0, 0);
    }
    setInDrivingWorld(true);
  }, []);

  const backToPortfolio = useCallback(() => {
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", "/");
      window.scrollTo(0, 0);
    }
    setInDrivingWorld(false);
  }, []);

  useEffect(() => {
    // Background idle prefetch after initial portfolio renders so clicking ENTER MY 3D WORLD is instant
    const timer = setTimeout(() => {
      loadDrivingWorld().catch(() => {});
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  if (inDrivingWorld) {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-slate-950 font-mono text-sm text-sky-300">
            Initializing 3D Driving World...
          </div>
        }
      >
        <DrivingWorldPage onBackToPortfolio={backToPortfolio} />
      </Suspense>
    );
  }

  return (
    <PortfolioHome
      onEnterDrivingWorld={enterDrivingWorld}
      onPreloadDrivingWorld={loadDrivingWorld}
    />
  );
}
