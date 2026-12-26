import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { WORLD_DESTINATIONS } from "../constants/drivingWorldData";
import { DrivingAudioEngine } from "../utils/drivingAudio";
import { DrivingWorldScene } from "../components/three/driving/DrivingWorldScene";
import { DrivingLoadingScreen } from "../components/driving/DrivingLoadingScreen";
import { DrivingWelcomeOverlay } from "../components/driving/DrivingWelcomeOverlay";
import { DrivingHud } from "../components/driving/DrivingHud";
import { DestinationModal } from "../components/driving/DestinationModal";

const SEASON_MODES = ["auto", "spring", "summer", "rain", "winter"];
const CAMERA_VIEWS = ["chase", "cockpit", "cinematic"];

/**
 * Standalone full-screen Open-World 3D Interactive Driving Portfolio (`/3d-world`).
 * Non-blocking Live Side HUD shows chapter details while driving alongside 3D site monuments.
 */
export default function DrivingWorldPage({ onBackToPortfolio }) {
  const [sceneReady, setSceneReady] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [experiencePhase, setExperiencePhase] = useState("welcome");
  const [cameraView, setCameraView] = useState("chase");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [seasonMode, setSeasonMode] = useState("auto");
  const [vehicleType, setVehicleType] = useState("car");

  // Autonomous Tour State
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [autoTourTargetIdx, setAutoTourTargetIdx] = useState(0);
  const [autoTourSecondsLeft, setAutoTourSecondsLeft] = useState(0);
  const [autoTourPausedAtStop, setAutoTourPausedAtStop] = useState(false);
  const [autoTourUserPaused, setAutoTourUserPaused] = useState(false);
  const [gameComplete, setGameComplete] = useState(false);

  const [graphicsQuality, setGraphicsQuality] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) {
      return "medium";
    }
    return "high";
  });

  const touchPrefManualRef = useRef(false);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
      : false
  );

  useEffect(() => {
    const syncTouchMode = () => {
      if (touchPrefManualRef.current) return;
      setShowTouchControls(
        window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024
      );
    };
    window.addEventListener("resize", syncTouchMode, { passive: true });
    return () => window.removeEventListener("resize", syncTouchMode);
  }, []);

  const [nearbyDest, setNearbyDest] = useState(null);
  const [sidePanelDismissed, setSidePanelDismissed] = useState(false);
  const [panelProjectIdx, setPanelProjectIdx] = useState(0);
  const [panelOpenSeq, setPanelOpenSeq] = useState(0);
  const [activeSkill, setActiveSkill] = useState(null);
  const [collectedKeys, setCollectedKeys] = useState([]);
  const [nearHomeGarage, setNearHomeGarage] = useState(false);
  const garageUnlocked = collectedKeys.length >= WORLD_DESTINATIONS.length;
  const [hud, setHud] = useState({
    x: -12,
    z: -140,
    yaw: Math.PI / 2,
    kmh: 0,
    gear: "N",
    isStopped: true,
    nearCar: true,
    activeSeason: "spring",
  });

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
  });
  const actionRef = useRef(null);
  const pausedRef = useRef(paused);
  const audioEngine = useMemo(() => new DrivingAudioEngine(), []);

  useEffect(() => {
    pausedRef.current = paused;
    audioEngine.setPaused(paused || (typeof document !== "undefined" && document.hidden));
  }, [paused, audioEngine]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevBg = document.body.style.backgroundColor;
    document.body.style.overflow = "hidden";
    document.body.style.backgroundColor = "#030712";

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.backgroundColor = prevBg;
      audioEngine.dispose();
    };
  }, [audioEngine]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, [audioEngine]);

  const handleSitInside = useCallback(() => {
    audioEngine.resume();
    setAutoTourActive(false);
    setExperiencePhase("boarding");
  }, [audioEngine]);

  const handleExploreOnFoot = useCallback(() => {
    audioEngine.resume();
    setAutoTourActive(false);
    setExperiencePhase("on_foot");
  }, [audioEngine]);

  const handleCollectKey = useCallback(
    (destId) => {
      if (!destId) return;
      setCollectedKeys((prev) => {
        if (prev.includes(destId)) return prev;
        const next = [...prev, destId];
        if (next.length >= WORLD_DESTINATIONS.length) {
          audioEngine.playGarageUnlock();
        } else {
          audioEngine.playKeyCollect();
        }
        return next;
      });
    },
    [audioEngine]
  );

  const handleStartAutoTour = useCallback(
    (fromBeginning = false) => {
      if (experiencePhase === "exiting" || experiencePhase === "reboarding") return;
      audioEngine.resume();
      setSidePanelDismissed(false);
      setGameComplete(false);
      setPaused(false);
      let startIdx = 0;
      if (fromBeginning) {
        setCollectedKeys([]);
        setNearHomeGarage(false);
        actionRef.current?.resetCar();
      } else {
        const missingIdx = WORLD_DESTINATIONS.findIndex((d) => !collectedKeys.includes(d.id));
        startIdx = missingIdx === -1 ? WORLD_DESTINATIONS.length : missingIdx;
      }
      setAutoTourTargetIdx(startIdx);
      setAutoTourSecondsLeft(0);
      setAutoTourPausedAtStop(false);
      setAutoTourActive(true);
      setExperiencePhase((prev) => {
        if (prev === "welcome" || prev === "on_foot") return "boarding";
        if (prev === "cockpit_ready") {
          setCameraView("chase");
          return "driving";
        }
        setCameraView("chase");
        return prev;
      });
    },
    [audioEngine, collectedKeys, experiencePhase]
  );

  const handleStopAutoTour = useCallback(() => {
    setAutoTourActive(false);
    setAutoTourPausedAtStop(false);
    setAutoTourUserPaused(false);
    setAutoTourSecondsLeft(0);
  }, []);

  const handleBoardingComplete = useCallback(() => {
    if (autoTourActive) {
      setCameraView("chase");
      setExperiencePhase("driving");
    } else {
      setExperiencePhase("cockpit_ready");
    }
  }, [autoTourActive]);

  const handleReboardComplete = useCallback(() => {
    setCameraView("chase");
    setExperiencePhase("driving");
  }, []);

  const handleExitComplete = useCallback(() => {
    setExperiencePhase("on_foot");
  }, []);

  const handleStartJourney = useCallback(() => {
    audioEngine.resume();
    audioEngine.playIgnition(vehicleType);
    setCameraView("chase");
    setExperiencePhase("driving");
  }, [audioEngine, vehicleType]);

  const handleToggleVehicleType = useCallback(
    (nextType) => {
      setVehicleType((cur) => {
        const resolved = typeof nextType === "string" ? nextType : cur === "car" ? "bike" : "car";
        if (resolved !== cur) {
          audioEngine.resume();
          audioEngine.playIgnition(resolved);
        }
        return resolved;
      });
    },
    [audioEngine]
  );

  const handleDestinationNearby = useCallback((dest) => {
    setNearbyDest((prev) => {
      if (dest?.id !== prev?.id) {
        setSidePanelDismissed(false);
        setPanelProjectIdx(0);
      }
      return dest;
    });
  }, []);

  const handleOpenDestination = useCallback((dest, projectIdx = 0) => {
    if (!dest) return;
    setNearbyDest(dest);
    setPanelProjectIdx(projectIdx);
    setPanelOpenSeq((seq) => seq + 1);
    setSidePanelDismissed(false);
  }, []);

  const handleAdvanceAutoTour = useCallback(() => {
    setAutoTourPausedAtStop(false);
    setAutoTourUserPaused(false);
    setAutoTourSecondsLeft(0);
    const nextSequential = autoTourTargetIdx + 1;
    if (nextSequential < WORLD_DESTINATIONS.length) {
      setAutoTourTargetIdx(nextSequential);
    } else {
      const missingIdx = WORLD_DESTINATIONS.findIndex((d) => !collectedKeys.includes(d.id));
      setAutoTourTargetIdx(missingIdx !== -1 ? missingIdx : WORLD_DESTINATIONS.length);
    }
  }, [autoTourTargetIdx, collectedKeys]);

  // Auto-Tour countdown (automatically pauses cleanly if user browses projects/tabs manually)
  useEffect(() => {
    if (!autoTourActive || !autoTourPausedAtStop || autoTourUserPaused || paused) {
      return undefined;
    }

    const timer = setInterval(() => {
      setAutoTourSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => {
            handleAdvanceAutoTour();
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [autoTourActive, autoTourPausedAtStop, autoTourUserPaused, paused, handleAdvanceAutoTour]);

  const handleAutoTourArrived = useCallback(
    (dest, idx) => {
      handleCollectKey(dest.id);
      setNearbyDest(dest);
      setSidePanelDismissed(false);
      setPanelProjectIdx(0);
      setAutoTourTargetIdx(idx);
      const dwellSeconds = dest.id === "projects" || dest.id === "internships" ? 8 : 6;
      setAutoTourSecondsLeft(dwellSeconds);
      setAutoTourUserPaused(false);
      setAutoTourPausedAtStop(true);
    },
    [handleCollectKey]
  );

  const handleDestinationArrive = useCallback(
    (dest, forceOpen = false, projectIdx = 0) => {
      if (!dest) return;
      handleCollectKey(dest.id);
      handleOpenDestination(dest, projectIdx);
      if (forceOpen) {
        if (autoTourActive && autoTourPausedAtStop) {
          setAutoTourUserPaused(true);
        } else {
          setAutoTourActive(false);
          setAutoTourPausedAtStop(false);
        }
      }
    },
    [handleCollectKey, handleOpenDestination, autoTourActive, autoTourPausedAtStop]
  );

  const handleCycleCamera = useCallback(() => {
    setCameraView((cur) => CAMERA_VIEWS[(CAMERA_VIEWS.indexOf(cur) + 1) % CAMERA_VIEWS.length]);
  }, []);

  const handleToggleVehicle = useCallback(() => {
    setAutoTourActive(false);
    setAutoTourPausedAtStop(false);
    if (experiencePhase === "driving") {
      setExperiencePhase("exiting");
    } else if (experiencePhase === "on_foot") {
      setExperiencePhase("reboarding");
    }
  }, [experiencePhase]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const code = e.code;
      const isDriveKey =
        code === "KeyW" ||
        code === "ArrowUp" ||
        code === "KeyS" ||
        code === "ArrowDown" ||
        code === "KeyA" ||
        code === "ArrowLeft" ||
        code === "KeyD" ||
        code === "ArrowRight";

      if (isDriveKey && autoTourActive) {
        setAutoTourActive(false);
        setAutoTourPausedAtStop(false);
        setAutoTourSecondsLeft(0);
      }

      if (code === "KeyW" || code === "ArrowUp") keysRef.current.forward = true;
      if (code === "KeyS" || code === "ArrowDown") keysRef.current.backward = true;
      if (code === "KeyA" || code === "ArrowLeft") keysRef.current.left = true;
      if (code === "KeyD" || code === "ArrowRight") keysRef.current.right = true;
      if (code === "Space") {
        if (experiencePhase === "driving") e.preventDefault();
        keysRef.current.handbrake = true;
      }

      if (e.repeat) return;

      if (code === "KeyC" && (experiencePhase === "driving" || experiencePhase === "cockpit_ready")) {
        handleCycleCamera();
      } else if (code === "KeyV") {
        handleToggleVehicleType();
      } else if (code === "KeyE") {
        if (experiencePhase === "driving" || experiencePhase === "on_foot") {
          handleToggleVehicle();
        } else if (experiencePhase === "welcome") {
          handleSitInside();
        }
      } else if (code === "KeyF") {
        if (nearbyDest) {
          setSidePanelDismissed((v) => !v);
        }
      } else if (code === "Escape") {
        if (gameComplete) {
          setGameComplete(false);
        } else if (experiencePhase === "driving" || experiencePhase === "on_foot") {
          setPaused((p) => !p);
        }
      }
    };

    const onKeyUp = (e) => {
      const code = e.code;
      if (code === "KeyW" || code === "ArrowUp") keysRef.current.forward = false;
      if (code === "KeyS" || code === "ArrowDown") keysRef.current.backward = false;
      if (code === "KeyA" || code === "ArrowLeft") keysRef.current.left = false;
      if (code === "KeyD" || code === "ArrowRight") keysRef.current.right = false;
      if (code === "Space") keysRef.current.handbrake = false;
    };

    const onBlur = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        handbrake: false,
      };
      audioEngine.setPaused(true);
    };

    const onFocus = () => {
      if (!pausedRef.current && !document.hidden) {
        audioEngine.setPaused(false);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        onBlur();
      } else if (!pausedRef.current) {
        audioEngine.setPaused(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [
    experiencePhase,
    nearbyDest,
    autoTourActive,
    gameComplete,
    audioEngine,
    handleCycleCamera,
    handleToggleVehicle,
    handleToggleVehicleType,
    handleSitInside,
  ]);

  const handleTouchKey = useCallback(
    (key, isDown) => {
      if (isDown && autoTourActive) {
        setAutoTourActive(false);
        setAutoTourPausedAtStop(false);
        setAutoTourSecondsLeft(0);
      }
      keysRef.current[key] = isDown;
    },
    [autoTourActive]
  );

  const handleTeleport = useCallback(
    (destId) => {
      if (experiencePhase === "exiting" || experiencePhase === "reboarding") return;
      setAutoTourActive(false);
      setAutoTourPausedAtStop(false);
      setGameComplete(false);
      const found = WORLD_DESTINATIONS.find((d) => d.id === destId);
      if (found) {
        setNearbyDest(found);
        setSidePanelDismissed(false);
      }
      actionRef.current?.teleportTo(destId);
      setExperiencePhase((prev) =>
        prev === "welcome" || prev === "boarding" || prev === "cockpit_ready" ? "driving" : prev
      );
    },
    [experiencePhase]
  );

  const handleTeleportHome = useCallback(() => {
    if (experiencePhase === "exiting" || experiencePhase === "reboarding") return;
    setAutoTourActive(false);
    setAutoTourPausedAtStop(false);
    setGameComplete(false);
    setNearbyDest(null);
    actionRef.current?.teleportToHome();
    setExperiencePhase((prev) =>
      prev === "welcome" || prev === "boarding" || prev === "cockpit_ready" ? "driving" : prev
    );
  }, [experiencePhase]);

  const handleParkInGarage = useCallback(() => {
    if (!garageUnlocked) return;
    setAutoTourActive(false);
    setAutoTourPausedAtStop(false);
    setNearbyDest(null);
    actionRef.current?.parkInGarage();
  }, [garageUnlocked]);

  const handleParkedAtGarage = useCallback(() => {
    setAutoTourActive(false);
    setAutoTourPausedAtStop(false);
    setAutoTourUserPaused(false);
    setAutoTourSecondsLeft(0);
    setNearbyDest(null);
    setSidePanelDismissed(true);
    setGameComplete(true);
  }, []);

  const isExploring = experiencePhase === "driving" || experiencePhase === "on_foot";
  const showSideCard = Boolean(isExploring && nearbyDest && !sidePanelDismissed && !paused && !gameComplete);

  const handleLoaderDone = useCallback(() => setShowLoader(false), []);
  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-slate-950 text-white">
      <AnimatePresence>
        {showLoader && (
          <DrivingLoadingScreen ready={sceneReady} onDone={handleLoaderDone} />
        )}
      </AnimatePresence>

      <DrivingWorldScene
        experiencePhase={experiencePhase}
        cameraView={cameraView}
        paused={paused}
        modalOpen={autoTourPausedAtStop}
        graphicsQuality={graphicsQuality}
        seasonMode={seasonMode}
        vehicleType={vehicleType}
        activeDestId={nearbyDest?.id}
        activeSkill={activeSkill}
        autoTourActive={autoTourActive}
        autoTourTargetIdx={autoTourTargetIdx}
        gameComplete={gameComplete}
        collectedKeys={collectedKeys}
        garageUnlocked={garageUnlocked}
        keysRef={keysRef}
        audioEngine={audioEngine}
        actionRef={actionRef}
        onBoardingComplete={handleBoardingComplete}
        onReboardComplete={handleReboardComplete}
        onExitComplete={handleExitComplete}
        onDestinationNearby={handleDestinationNearby}
        onDestinationArrive={handleDestinationArrive}
        onAutoTourArrived={handleAutoTourArrived}
        onCollectKey={handleCollectKey}
        onNearHomeGarage={setNearHomeGarage}
        onParkedAtGarage={handleParkedAtGarage}
        onActiveSkillChange={setActiveSkill}
        onHudTick={setHud}
        onReady={handleSceneReady}
      />

      {!showLoader && (
        <DrivingWelcomeOverlay
          experiencePhase={experiencePhase}
          autoTourActive={autoTourActive}
          gameComplete={gameComplete}
          vehicleType={vehicleType}
          onSitInside={handleSitInside}
          onStartAutoTour={() => handleStartAutoTour(false)}
          onExploreOnFoot={handleExploreOnFoot}
          onStartJourney={handleStartJourney}
          onFreeRoamAfterVictory={() => {
            setGameComplete(false);
            setExperiencePhase("driving");
          }}
          onReplayAutoTour={() => handleStartAutoTour(true)}
          onOpenContactAfterVictory={() => {
            setGameComplete(false);
            handleTeleport("contact");
          }}
          onBackToPortfolio={onBackToPortfolio}
        />
      )}

      <DrivingHud
        experiencePhase={experiencePhase}
        hud={hud}
        cameraView={cameraView}
        nearbyDest={nearbyDest}
        sidePanelDismissed={sidePanelDismissed}
        activeSkill={activeSkill}
        paused={paused}
        muted={muted}
        seasonMode={seasonMode}
        graphicsQuality={graphicsQuality}
        showTouchControls={showTouchControls}
        autoTourActive={autoTourActive}
        autoTourTargetIdx={autoTourTargetIdx}
        vehicleType={vehicleType}
        collectedKeys={collectedKeys}
        garageUnlocked={garageUnlocked}
        nearHomeGarage={nearHomeGarage}
        onBackToPortfolio={onBackToPortfolio}
        onTogglePause={() => setPaused((p) => !p)}
        onToggleMute={handleToggleMute}
        onCycleCamera={handleCycleCamera}
        onToggleExitEnter={handleToggleVehicle}
        onToggleVehicleType={handleToggleVehicleType}
        onCycleSeasonMode={() =>
          setSeasonMode((cur) => SEASON_MODES[(SEASON_MODES.indexOf(cur) + 1) % SEASON_MODES.length])
        }
        onChangeGraphics={setGraphicsQuality}
        onToggleTouchControls={() => {
          touchPrefManualRef.current = true;
          setShowTouchControls((v) => !v);
        }}
        onToggleAutoTour={() =>
          autoTourActive ? handleStopAutoTour() : handleStartAutoTour(false)
        }
        onOpenDestination={handleOpenDestination}
        onTeleportDestination={handleTeleport}
        onTeleportHome={handleTeleportHome}
        onParkInGarage={handleParkInGarage}
        onResetCar={() => {
          setAutoTourActive(false);
          setAutoTourPausedAtStop(false);
          setGameComplete(false);
          actionRef.current?.resetCar();
          setExperiencePhase("driving");
        }}
        onTouchKey={handleTouchKey}
      />

      {showSideCard && (
        <DestinationModal
          key={`${nearbyDest.id}-${panelProjectIdx}-${panelOpenSeq}`}
          destination={nearbyDest}
          initialProjectIdx={panelProjectIdx}
          autoTourState={
            autoTourActive && autoTourPausedAtStop
              ? {
                  active: true,
                  pausedByUser: autoTourUserPaused,
                  currentStep: autoTourTargetIdx + 1,
                  totalSteps: WORLD_DESTINATIONS.length,
                  secondsLeft: autoTourSecondsLeft,
                  onNextNow: handleAdvanceAutoTour,
                  onStopAuto: handleStopAutoTour,
                }
              : null
          }
          onManualInspect={() => {
            if (autoTourActive && autoTourPausedAtStop) {
              setAutoTourUserPaused(true);
            }
          }}
          onClose={() => {
            if (autoTourActive) {
              handleStopAutoTour();
            }
            setSidePanelDismissed(true);
          }}
        />
      )}
    </div>
  );
}
