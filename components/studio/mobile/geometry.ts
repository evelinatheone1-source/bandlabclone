/** Phone studio geometry, measured from the BandLab iOS capture (values are CSS px at 402pt wide). */
export const LANE_LEFT = 56
export const ROW_HEIGHT = 72
export const CLIP_INSET = 2
export const CLIP_HEIGHT = 68
export const RULER_BAND = 24
/** Screen x where the playhead stays pinned; beat 0 of the timeline content starts on this same x. */
export const PLAYHEAD_ANCHOR_X = 200.8
export const SPARE_ROWS = 4
/** Horizontal centres of the seven transport buttons on the 402pt-wide transport bar. */
export const TRANSPORT_CENTERS = [27.9, 84.3, 140.8, 200.85, 262.3, 317.4, 373.9]

/**
 * Track headers fill the gutter left of beat 0, so their open edge sits on the playhead anchor at
 * 00:00 and follows the beat-0 ruler line left until only the mic column is left.
 */
export const RAIL_EXPANDED_WIDTH = PLAYHEAD_ANCHOR_X
export const RAIL_COLLAPSED_WIDTH = 56
/** Timeline scroll (px) at which beat 0 has slid from the anchor to the collapsed column edge. */
export const RAIL_COLLAPSE_TRAVEL = RAIL_EXPANDED_WIDTH - RAIL_COLLAPSED_WIDTH

export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
