export type AutoPitchScaleName =
  | "Chromatic"
  | "Major"
  | "Minor"
  | "Harmonic Minor"
  | "Pentatonic"

export type AutoPitchPresetId = "classic" | "duet" | "big-harmony" | "natural" | "third" | "chip"

export type AutoPitchVocalRange = "low" | "mid" | "high"

export interface AutoPitchSettings {
  /** Power switch for this track's AutoPitch insert. */
  enabled: boolean
  /** Bypass keeps the insert (and its latency compensation) in the chain. */
  bypass: boolean
  /** 0..100 — how much of the distance to the scale note is corrected. */
  amount: number
  /** 0..100 — how quickly the correction ratio glides to its new target. */
  speed: number
  /** 0..100 — relaxes mechanical correction while keeping the note in tune. */
  humanize: number
  formantPreserved: boolean
  /** Reference pitch for A4 in Hz (415..466, 440 default). */
  tuningHz: number
  inputGainDb: number
  outputGainDb: number
  /** 0..100 — 100 is fully corrected pitch, 0 is dry input. */
  dryWet: number
  preset: AutoPitchPresetId
  vocalRange: AutoPitchVocalRange
}

export const AUTOPITCH_TUNING_MIN = 415
export const AUTOPITCH_TUNING_MAX = 466
export const AUTOPITCH_GAIN_MIN = -24
export const AUTOPITCH_GAIN_MAX = 24

export const AUTOPITCH_PRESETS: Record<
  AutoPitchPresetId,
  {
    label: string
    amount: number
    speed: number
    humanize: number
    formantPreserved: boolean
    dryWet: number
  }
> = {
  classic: { label: "Classic", amount: 100, speed: 60, humanize: 15, formantPreserved: true, dryWet: 100 },
  duet: { label: "Duet", amount: 100, speed: 45, humanize: 30, formantPreserved: true, dryWet: 100 },
  "big-harmony": { label: "Big Harmony", amount: 95, speed: 50, humanize: 35, formantPreserved: true, dryWet: 100 },
  natural: { label: "Natural", amount: 65, speed: 35, humanize: 50, formantPreserved: true, dryWet: 100 },
  third: { label: "Third", amount: 100, speed: 55, humanize: 20, formantPreserved: true, dryWet: 100 },
  chip: { label: "Chip", amount: 100, speed: 95, humanize: 0, formantPreserved: false, dryWet: 100 },
}

export const DEFAULT_AUTOPITCH_SETTINGS: AutoPitchSettings = {
  enabled: false,
  bypass: false,
  amount: 100,
  speed: 60,
  humanize: 15,
  formantPreserved: true,
  tuningHz: 440,
  inputGainDb: 0,
  outputGainDb: 0,
  dryWet: 100,
  preset: "classic",
  vocalRange: "mid",
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/** Validates persisted or partial settings. Used when loading saved projects. */
export function normalizeAutoPitchSettings(input: unknown): AutoPitchSettings {
  const source = (input && typeof input === "object" ? input : {}) as Partial<AutoPitchSettings>
  const preset: AutoPitchPresetId =
    source.preset && source.preset in AUTOPITCH_PRESETS ? source.preset : DEFAULT_AUTOPITCH_SETTINGS.preset
  const vocalRange: AutoPitchVocalRange =
    source.vocalRange === "low" || source.vocalRange === "mid" || source.vocalRange === "high"
      ? source.vocalRange
      : DEFAULT_AUTOPITCH_SETTINGS.vocalRange
  return {
    enabled: source.enabled === true,
    bypass: source.bypass === true,
    amount: clampNumber(source.amount, 0, 100, DEFAULT_AUTOPITCH_SETTINGS.amount),
    speed: clampNumber(source.speed, 0, 100, DEFAULT_AUTOPITCH_SETTINGS.speed),
    humanize: clampNumber(source.humanize, 0, 100, DEFAULT_AUTOPITCH_SETTINGS.humanize),
    formantPreserved:
      typeof source.formantPreserved === "boolean"
        ? source.formantPreserved
        : DEFAULT_AUTOPITCH_SETTINGS.formantPreserved,
    tuningHz: clampNumber(
      source.tuningHz,
      AUTOPITCH_TUNING_MIN,
      AUTOPITCH_TUNING_MAX,
      DEFAULT_AUTOPITCH_SETTINGS.tuningHz,
    ),
    inputGainDb: clampNumber(
      source.inputGainDb,
      AUTOPITCH_GAIN_MIN,
      AUTOPITCH_GAIN_MAX,
      DEFAULT_AUTOPITCH_SETTINGS.inputGainDb,
    ),
    outputGainDb: clampNumber(
      source.outputGainDb,
      AUTOPITCH_GAIN_MIN,
      AUTOPITCH_GAIN_MAX,
      DEFAULT_AUTOPITCH_SETTINGS.outputGainDb,
    ),
    dryWet: clampNumber(source.dryWet, 0, 100, DEFAULT_AUTOPITCH_SETTINGS.dryWet),
    preset,
    vocalRange,
  }
}

/** Resolved parameters sent to the AudioWorklet. */
export interface AutoPitchProcessorSettings {
  powered: boolean
  bypass: boolean
  /** 0..1 */
  amount: number
  /** 0..1 */
  speed: number
  /** 0..1 */
  humanize: number
  formantPreserved: boolean
  tuningHz: number
  inputGainDb: number
  outputGainDb: number
  /** 0..1 */
  dryWet: number
  /** Pitch classes (0..11) allowed by the selected key and scale. */
  scalePitchClasses: number[]
  minFrequency: number
  maxFrequency: number
  minVolumeDb: number
  clarityThreshold: number
}

export interface AutoPitchWorkletStatus {
  voiced: boolean
  /** Pitchy periodicity / voicing confidence, normalized to 0..1. */
  confidence: number
  /** Fractional MIDI note of the detected fundamental, null when unvoiced. */
  detectedMidi: number | null
  /** Integer MIDI note the singer is being corrected towards. */
  targetMidi: number | null
  /** Detected pitch deviation from the target note in cents. */
  cents: number | null
  /** Correction currently applied by the shifter, in cents. */
  shiftCents: number
  ratio: number
  inputPeakDb: number
  outputPeakDb: number
  latencyFrames: number
  processing: boolean
}

export type AutoPitchWorkletInMessage =
  | { type: "init"; wasmBinary: ArrayBuffer }
  | { type: "settings"; settings: AutoPitchProcessorSettings }
  | { type: "analysis-track"; targetMidi: Float32Array; frameHopFrames: number; frameOffsetFrames: number }
  | { type: "reset" }
  | { type: "record-start" }
  | { type: "record-stop" }

export type AutoPitchWorkletOutMessage =
  | { type: "ready"; blockSize: number; latencyFrames: number; sampleRate: number }
  | { type: "error"; message: string }
  | { type: "status"; status: AutoPitchWorkletStatus }
  | { type: "record-chunk"; pcm: Float32Array }
  | { type: "record-flushed" }

export interface AutoPitchKeyResult {
  root: number
  scale: "Major" | "Minor"
}

export interface AutoPitchSnapshot {
  /** WASM / worklet lifecycle. */
  phase: "idle" | "loading" | "ready" | "error"
  /** Fatal processor error (WASM failed to load, worklet unsupported, ...). */
  error: string | null
  /** Microphone permission / device error. */
  micError: string | null
  micActive: boolean
  recording: boolean
  /** True while the live input is actually being pitch-corrected. */
  processing: boolean
  status: AutoPitchWorkletStatus | null
  detectingKey: boolean
  detectProgress: number
  devices: { deviceId: string; label: string }[]
  selectedDeviceId: string | null
}
