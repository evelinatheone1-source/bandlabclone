import type { AutoPitchPresetId } from "@/src/audio/autopitch/types"
import type { AutoPitchGlyph } from "./autopitch-icons"

// BandLab's iOS AutoPitch screen: four sound families, each with its own animated ring around the
// strength dial. Settings map onto the real AutoPitch insert (pitch snap, speed, humanize, formants).

export type AutoPitchCategoryId = "essentials" | "hiphop" | "hyperpop" | "scifi"
export type AutoPitchRingStyle = "ticks" | "fire" | "bars" | "wave"

export interface AutoPitchPresetDef {
  id: string
  label: string
  category: AutoPitchCategoryId
  glyph: AutoPitchGlyph
  premium: boolean
  /** Insert preset the engine runs for this sound. */
  base: AutoPitchPresetId
  amount: number
  speed: number
  humanize: number
  formantPreserved: boolean
  dryWet: number
}

export interface AutoPitchCategoryDef {
  id: AutoPitchCategoryId
  label: string
  ring: AutoPitchRingStyle
  accent: string
  /** Lottie animation played behind the dial (reused from the Mastering screen). */
  lottie?: string
}

export const AUTOPITCH_CATEGORIES: AutoPitchCategoryDef[] = [
  { id: "essentials", label: "Essentials", ring: "ticks", accent: "#FFFFFF" },
  {
    id: "hiphop",
    label: "Hip Hop",
    ring: "fire",
    accent: "#F5331B",
    lottie: "/bandlab-official/mastering/bass-boost.json",
  },
  { id: "hyperpop", label: "Hyperpop", ring: "bars", accent: "#FF7A1A" },
  { id: "scifi", label: "Sci-Fi", ring: "wave", accent: "#18E3E7" },
]

export const AUTOPITCH_PRESETS: AutoPitchPresetDef[] = [
  // Essentials (screenshot 3: Classic, Duet, Big Harmony, Natural, Third, Chip)
  { id: "classic", label: "Classic", category: "essentials", glyph: "classic", premium: false, base: "classic", amount: 100, speed: 60, humanize: 15, formantPreserved: true, dryWet: 100 },
  { id: "duet", label: "Duet", category: "essentials", glyph: "duet", premium: false, base: "duet", amount: 100, speed: 45, humanize: 30, formantPreserved: true, dryWet: 100 },
  { id: "big-harmony", label: "Big Harmony", category: "essentials", glyph: "harmony", premium: false, base: "big-harmony", amount: 95, speed: 50, humanize: 35, formantPreserved: true, dryWet: 100 },
  { id: "natural", label: "Natural", category: "essentials", glyph: "atom", premium: true, base: "natural", amount: 65, speed: 35, humanize: 50, formantPreserved: true, dryWet: 100 },
  { id: "third", label: "Third", category: "essentials", glyph: "third", premium: true, base: "third", amount: 100, speed: 55, humanize: 20, formantPreserved: true, dryWet: 100 },
  { id: "chip", label: "Chip", category: "essentials", glyph: "chip", premium: true, base: "chip", amount: 100, speed: 95, humanize: 0, formantPreserved: false, dryWet: 100 },

  // Hip Hop (screenshot 4: Modern Rap, Stone, Yummy, Play Card, Ocean, Telephone)
  { id: "modern-rap", label: "Modern Rap", category: "hiphop", glyph: "rap", premium: false, base: "classic", amount: 100, speed: 88, humanize: 4, formantPreserved: true, dryWet: 100 },
  { id: "stone", label: "Stone", category: "hiphop", glyph: "stone", premium: true, base: "classic", amount: 100, speed: 70, humanize: 10, formantPreserved: true, dryWet: 100 },
  { id: "yummy", label: "Yummy", category: "hiphop", glyph: "yummy", premium: true, base: "chip", amount: 100, speed: 80, humanize: 5, formantPreserved: true, dryWet: 100 },
  { id: "play-card", label: "Play Card", category: "hiphop", glyph: "playcard", premium: true, base: "classic", amount: 95, speed: 66, humanize: 12, formantPreserved: true, dryWet: 100 },
  { id: "ocean", label: "Ocean", category: "hiphop", glyph: "ocean", premium: true, base: "big-harmony", amount: 90, speed: 40, humanize: 35, formantPreserved: true, dryWet: 100 },
  { id: "telephone", label: "Telephone", category: "hiphop", glyph: "telephone", premium: true, base: "chip", amount: 100, speed: 90, humanize: 0, formantPreserved: false, dryWet: 100 },

  // Hyperpop (screenshot 5: Simulacrum, Ultrashift, Hyper, Bitz, Amped, AppleX)
  { id: "simulacrum", label: "Simulacrum", category: "hyperpop", glyph: "simulacrum", premium: false, base: "chip", amount: 100, speed: 92, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "ultrashift", label: "Ultrashift", category: "hyperpop", glyph: "ultrashift", premium: true, base: "chip", amount: 100, speed: 95, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "hyper", label: "Hyper", category: "hyperpop", glyph: "hyper", premium: true, base: "chip", amount: 100, speed: 94, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "bitz", label: "Bitz", category: "hyperpop", glyph: "bitz", premium: true, base: "chip", amount: 100, speed: 96, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "amped", label: "Amped", category: "hyperpop", glyph: "amped", premium: true, base: "classic", amount: 100, speed: 90, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "applex", label: "AppleX", category: "hyperpop", glyph: "applex", premium: true, base: "big-harmony", amount: 100, speed: 88, humanize: 0, formantPreserved: false, dryWet: 100 },

  // Sci-Fi (screenshot 6: Robot, Futurescape, Krafty, Gorgon, Halo, Drone)
  { id: "robot", label: "Robot", category: "scifi", glyph: "robot", premium: false, base: "chip", amount: 100, speed: 98, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "futurescape", label: "Futurescape", category: "scifi", glyph: "futurescape", premium: true, base: "big-harmony", amount: 100, speed: 90, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "krafty", label: "Krafty", category: "scifi", glyph: "krafty", premium: true, base: "classic", amount: 100, speed: 92, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "gorgon", label: "Gorgon", category: "scifi", glyph: "gorgon", premium: true, base: "classic", amount: 100, speed: 94, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "halo", label: "Halo", category: "scifi", glyph: "halo", premium: true, base: "big-harmony", amount: 100, speed: 88, humanize: 0, formantPreserved: false, dryWet: 100 },
  { id: "drone", label: "Drone", category: "scifi", glyph: "drone", premium: true, base: "natural", amount: 100, speed: 70, humanize: 0, formantPreserved: false, dryWet: 100 },
]

export function autoPitchPreset(id: string | null | undefined): AutoPitchPresetDef | undefined {
  if (!id) return undefined
  return AUTOPITCH_PRESETS.find((preset) => preset.id === id)
}

/** First preset of a family (used when a track has no AutoPitch preset picked yet). */
export function defaultPresetForCategory(category: AutoPitchCategoryId): AutoPitchPresetDef {
  const found = AUTOPITCH_PRESETS.find((preset) => preset.category === category && !preset.premium)
  return found ?? AUTOPITCH_PRESETS[0]
}

/** Strength words shown under the dial, from silent to fully snapped. */
export function strengthLabel(amount: number): string {
  if (amount <= 0) return "Off"
  if (amount < 25) return "Lightest"
  if (amount < 50) return "Light"
  if (amount < 70) return "Medium"
  if (amount < 90) return "Heavy"
  return "Heaviest"
}

const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
const SCALE_SHORT: Record<string, string> = {
  Chromatic: "chrom",
  Major: "maj",
  Minor: "min",
  "Harmonic Minor": "harm min",
  Pentatonic: "pent",
}

/** "G#/Ab maj" — sharps first, then the flat spelling, like the BandLab key pill. */
export function autoPitchKeyLabel(root: number, scale: string): string {
  const index = ((Math.round(root) % 12) + 12) % 12
  const sharp = SHARP[index]
  const flat = FLAT[index]
  const name = sharp === flat ? sharp : `${sharp}/${flat}`
  return `${name} ${SCALE_SHORT[scale] ?? "maj"}`
}
