import { ProjectsExhibition3D } from "./ProjectsExhibition3D";
import { SectionMiniWorlds3D } from "./SectionMiniWorlds3D";

/**
 * Composes all 3D Mini-Worlds along the universe journey corridor:
 * - About (z = -26): Developer Studio Diorama
 * - Education (z = -52): GIFT Autonomous Campus Observatory
 * - Experience (z = -78): 3 Interconnected Internship Workstations
 * - Skills (z = -104): Interactive Tech Galaxy with 14 labeled 3D Badges
 * - Projects (z = -136): Centered Clickable & Draggable 5-Project Holographic Carousel
 * - Certifications (z = -160): Trophy & Certificate Hall + Official Resume Hologram
 * - Contact (z = -186): Earth Globe Stargate / Garden Communication Portal
 */
export function WorldLandmarks({
  themeBlendRef,
  activeProjectIdx,
  hoveredProjectIdx,
  projectInspectOpen,
  projectControlRef,
  worldControlRef,
  hoveredSkillColor,
  activeExpIdx,
  hoveredCertIdx,
}) {
  return (
    <>
      <SectionMiniWorlds3D
        themeBlendRef={themeBlendRef}
        worldControlRef={worldControlRef}
        hoveredSkillColor={hoveredSkillColor}
        activeExpIdx={activeExpIdx}
        hoveredCertIdx={hoveredCertIdx}
      />

      <ProjectsExhibition3D
        themeBlendRef={themeBlendRef}
        activeProjectIdx={activeProjectIdx}
        hoveredProjectIdx={hoveredProjectIdx}
        inspectOpen={projectInspectOpen}
        projectControlRef={projectControlRef}
      />
    </>
  );
}
