import rawCatalog from "@/public/bandlab-official/sounds/catalog.json"

export const METRONOME_SOUNDS = [
  { id: "sineburst", label: "Sine burst" },
  { id: "clave", label: "Clave" },
  { id: "hat", label: "Hat" },
  { id: "rim", label: "Rim" },
] as const

export type MetronomeSoundId = (typeof METRONOME_SOUNDS)[number]["id"]

export function isMetronomeSound(value: unknown): value is MetronomeSoundId {
  return METRONOME_SOUNDS.some((sound) => sound.id === value)
}

/** Web Audio decode of the official Mix Editor click clips (PCM WAV). */
export function metronomeSampleUrl(sound: MetronomeSoundId, accented: boolean): string {
  return `/bandlab-official/metronome/${sound}_${accented ? "accented" : "unaccented"}.wav`
}

export const MASTERING_PRESETS = [
  { id: "universal", name: "Universal", animation: "/bandlab-official/mastering/universal.json" },
  { id: "bass-boost", name: "Bass Boost", animation: "/bandlab-official/mastering/bass-boost.json" },
  { id: "cinematic", name: "Cinematic", animation: "/bandlab-official/mastering/cinematic.json" },
  { id: "clarity", name: "Clarity", animation: "/bandlab-official/mastering/clarity.json" },
  { id: "natural", name: "Natural", animation: "/bandlab-official/mastering/natural.json" },
  { id: "punch", name: "Punch", animation: "/bandlab-official/mastering/punch.json" },
  { id: "spatial", name: "Spatial", animation: "/bandlab-official/mastering/spatial.json" },
  { id: "tape", name: "Tape", animation: "/bandlab-official/mastering/tape.json" },
] as const

export const CONFETTI_ANIMATION = "/bandlab-official/lottie/confetti.json"

export interface BandlabSample {
  id: string
  name: string
  instrument: string
  duration: number
  genres: string[]
  characters: string[]
  /** AAC preview used by the sound browser */
  audioUrl: string
  /** Original PCM WAV used when adding the sound to the project */
  wavUrl: string
  imageUrl: string
  waveform: number[]
  bpm?: number
  key?: string
}

export interface BandlabPack {
  id: string
  name: string
  creator: string | null
  description: string
  samplesCount: number
  genres: string[]
  audioUrl: string
  imageUrl: string
}

export interface BandlabSoundsCatalog {
  source: string
  loops: BandlabSample[]
  oneShots: BandlabSample[]
  packs: BandlabPack[]
}

export const bandlabSounds = rawCatalog as BandlabSoundsCatalog

export function prettySoundName(name: string): string {
  return name
    .replace(/_/g, " ")
    .replace(/\s+4bar$/i, "")
    .trim()
}

export function instrumentLabel(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : ""
}
