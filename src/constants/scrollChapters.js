/**
 * Smooth continuous 1:1 scroll mapping across all chapters so camera, character,
 * and 3D world start gliding immediately from the very first pixel of scroll with zero stalls.
 */
export function shapeSectionProgress(rawProgress) {
  return Math.min(1, Math.max(0, rawProgress || 0));
}

export function getNearestSectionIndex(rawProgress, sectionCount = 9) {
  const maxIdx = Math.max(0, sectionCount - 1);
  const clamped = Math.min(1, Math.max(0, rawProgress || 0));
  return Math.min(maxIdx, Math.max(0, Math.round(clamped * maxIdx)));
}
