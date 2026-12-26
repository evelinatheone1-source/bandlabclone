import type {
  AutoPitchKeyResult,
  AutoPitchScaleName,
  AutoPitchVocalRange,
} from "./types"

export const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const

export const AUTOPITCH_SCALES: AutoPitchScaleName[] = [
  "Chromatic",
  "Major",
  "Minor",
  "Harmonic Minor",
  "Pentatonic",
]

export const SCALE_INTERVALS: Record<AutoPitchScaleName, number[]> = {
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  Major: [0, 2, 4, 5, 7, 9, 11],
  Minor: [0, 2, 3, 5, 7, 8, 10],
  "Harmonic Minor": [0, 2, 3, 5, 7, 8, 11],
  Pentatonic: [0, 2, 4, 7, 9],
}

export function isAutoPitchScale(value: unknown): value is AutoPitchScaleName {
  return typeof value === "string" && (AUTOPITCH_SCALES as string[]).includes(value)
}

/** Pitch classes (0..11) belonging to a key root and scale. */
export function pitchClassesFor(root: number, scale: AutoPitchScaleName): number[] {
  const safeRoot = ((Math.round(root) % 12) + 12) % 12
  const intervals = SCALE_INTERVALS[scale] ?? SCALE_INTERVALS.Major
  const classes = new Set<number>()
  for (const interval of intervals) classes.add((safeRoot + interval) % 12)
  return [...classes].sort((a, b) => a - b)
}

/** Human readable note name for a MIDI note (69 -> "A4"). */
export function midiNoteName(midi: number): string {
  const rounded = Math.round(midi)
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12]
  const octave = Math.floor(rounded / 12) - 1
  return `${name}${octave}`
}

export function midiNoteLabel(midi: number | null | undefined): string {
  return midi === null || midi === undefined || !Number.isFinite(midi) ? "—" : midiNoteName(midi)
}

export const VOCAL_RANGES: Record<AutoPitchVocalRange, { label: string; min: number; max: number }> = {
  low: { label: "Low", min: 65, max: 420 },
  mid: { label: "Mid", min: 85, max: 800 },
  high: { label: "High", min: 140, max: 1200 },
}

/** Krumhansl-Kessler key profiles used by the AutoDetect Key feature. */
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

function correlation(a: number[], b: number[]): number {
  const n = a.length
  let meanA = 0
  let meanB = 0
  for (let i = 0; i < n; i++) {
    meanA += a[i]
    meanB += b[i]
  }
  meanA /= n
  meanB /= n
  let numerator = 0
  let denomA = 0
  let denomB = 0
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA
    const db = b[i] - meanB
    numerator += da * db
    denomA += da * da
    denomB += db * db
  }
  if (denomA === 0 || denomB === 0) return 0
  return numerator / Math.sqrt(denomA * denomB)
}

/** `histogram` holds accumulated voice weight per pitch class (0 = C). */
export function detectKeyFromHistogram(histogram: number[]): AutoPitchKeyResult | null {
  const total = histogram.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return null

  let best: AutoPitchKeyResult | null = null
  let bestScore = -Infinity
  for (let root = 0; root < 12; root++) {
    for (const [scale, profile] of [
      ["Major", MAJOR_PROFILE],
      ["Minor", MINOR_PROFILE],
    ] as const) {
      const rotated = profile.map((_, i) => histogram[(root + i) % 12] ?? 0)
      const score = correlation(rotated, profile)
      if (score > bestScore) {
        bestScore = score
        best = { root, scale }
      }
    }
  }
  return best && bestScore > 0.1 ? best : null
}
