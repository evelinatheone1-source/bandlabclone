import {
  DEFAULT_AUTOPITCH_SETTINGS,
  normalizeAutoPitchSettings,
  type AutoPitchScaleName,
  type AutoPitchSettings,
} from "@/src/audio/autopitch/types"
import { isAutoPitchScale, pitchClassesFor } from "@/src/audio/autopitch/scaleUtils"
import { isMetronomeSound, type MetronomeSoundId } from "@/lib/bandlab-official"
import { DEFAULT_FX_LIBRARY, normalizeFxLibrary, type FxLibrary } from "./mobile/fx-presets"

export type ScaleName = AutoPitchScaleName

export interface Region {
  id: string
  name: string
  /** start position in beats from the beginning of the project */
  start: number
  /** length in beats */
  length: number
  /** key into the audio buffer store for imported audio */
  bufferId?: string
  /** Private Vercel Blob pathname for the source clip, used to reload the project later. */
  bufferPathname?: string
  /** Id of the region this one is linked to; linked clips highlight together. */
  linkedTo?: string
  /** Clip gain in dB from the phone clip menu's Gain / Normalize tools. */
  gainDb?: number
  /** Fade lengths in milliseconds, ramped at the clip edges during playback. */
  fadeInMs?: number
  fadeOutMs?: number
  /** Plays the clip's audio backwards. */
  reversed?: boolean
  /** Repeats the clip's audio for the whole region length. */
  loop?: boolean
  /** Pitch offset in semitones from the Transpose tool. */
  transposeSemitones?: number
  /** Playback speed multiplier from the Timestretch tool (1 = original speed). */
  stretch?: number
  /** Runs the clip through the noise gate before playback. */
  denoise?: boolean
}

export const TRACK_COLORS = ["#f12c18", "#b400ff", "#ffaf13", "#ff8c2a", "#00c8d8", "#00c37d", "#2f93f6"] as const

export interface Track {
  id: string
  name: string
  color?: string
  kind: "voice" | "audio"
  muted: boolean
  solo: boolean
  volumeDb: number
  pan: number
  reverb: number
  collapsed: boolean
  regions: Region[]
  /** Per-track AutoPitch insert settings (saved with the project). */
  autopitch: AutoPitchSettings
  /** BandLab AutoPitch preset picked on the phone screen (e.g. "modern-rap"), saved with the project. */
  autopitchPresetId?: string | null
  /** FX preset this track processes its clips with; clips moved here take this sound. */
  fxPresetId?: string | null
}

export interface StudioDoc {
  name: string
  bpm: number
  keyRoot: number
  scale: ScaleName
  masterVolumeDb: number
  pxPerBeat: number
  snap: boolean
  metronome: boolean
  metronomeSound: MetronomeSoundId
  cycle: boolean
  cycleStart: number
  cycleEnd: number
  playhead: number
  selectedTrackId: string
  projectBars: number
  tracks: Track[]
  /** Voice/FX presets and the active preset for the phone Effects panel. */
  fx?: FxLibrary
}

export interface StudioState {
  doc: StudioDoc
  past: StudioDoc[]
  future: StudioDoc[]
  lastMergeKey: string | null
}

export const BEATS_PER_BAR = 4
export const BASE_PX_PER_BAR = 76.780861
export const BASE_PX_PER_BEAT = BASE_PX_PER_BAR / BEATS_PER_BAR
/** The iPhone studio capture spaces its ruler at 22.59px per beat (90.35px per bar); the desktop uses 19.2px. */
export const MOBILE_PX_PER_BEAT = 22.59
export const MIN_PX_PER_BEAT = 4.8

/** Keeps the phone ruler's spacing while still following the project's zoom. */
export function mobilePxPerBeat(pxPerBeat: number): number {
  return MOBILE_PX_PER_BEAT * (pxPerBeat / BASE_PX_PER_BEAT)
}
export const MAX_PX_PER_BEAT = 96
export const MIN_DB = -60
export const MAX_DB = 6
export const ZERO_DB_PERCENT = Math.SQRT1_2
export const MASTER_ZERO_DB_PERCENT = 2 / 3

export const KEY_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"]
export const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"]
export const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]
export const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10]

export const WHITE_KEYS: { name: string; pitch: number }[] = [
  { name: "C", pitch: 0 },
  { name: "D", pitch: 2 },
  { name: "E", pitch: 4 },
  { name: "F", pitch: 5 },
  { name: "G", pitch: 7 },
  { name: "A", pitch: 9 },
  { name: "B", pitch: 11 },
]

export const BLACK_KEYS: { top: string; bottom: string; pitch: number; slot: number }[] = [
  { top: "C♯", bottom: "D♭", pitch: 1, slot: 0 },
  { top: "D♯", bottom: "E♭", pitch: 3, slot: 1 },
  { top: "F♯", bottom: "G♭", pitch: 6, slot: 3 },
  { top: "G♯", bottom: "A♭", pitch: 8, slot: 4 },
  { top: "A♯", bottom: "B♭", pitch: 10, slot: 5 },
]

export const SCALE_ABBR: Record<ScaleName, string> = {
  Chromatic: "chrom",
  Major: "maj",
  Minor: "min",
  "Harmonic Minor": "harm min",
  Pentatonic: "pent",
}

export function scalePitches(root: number, scale: ScaleName): Set<number> {
  return new Set(pitchClassesFor(root, isAutoPitchScale(scale) ? scale : "Major"))
}

export function keyLabel(root: number, scale: ScaleName): string {
  return `${KEY_NAMES[root]} ${SCALE_ABBR[scale] ?? "maj"}`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export const TRACK_HEIGHT = 82
export const COLLAPSED_TRACK_HEIGHT = 40

export function trackHeight(track: Pick<Track, "collapsed">): number {
  return track.collapsed ? COLLAPSED_TRACK_HEIGHT : TRACK_HEIGHT
}

/** Track faders and the aux volume fader are tapered: 0 dB sits at ~70.7% of the travel. */
export function dbToPercent(db: number): number {
  if (db <= MIN_DB) return 0
  if (db <= 0) return (db - MIN_DB) / -MIN_DB * ZERO_DB_PERCENT
  return ZERO_DB_PERCENT + (db / MAX_DB) * (1 - ZERO_DB_PERCENT)
}

export function percentToDb(percent: number): number {
  const p = clamp(percent, 0, 1)
  if (p <= 0) return MIN_DB
  if (p <= ZERO_DB_PERCENT) return MIN_DB + (p / ZERO_DB_PERCENT) * -MIN_DB
  return ((p - ZERO_DB_PERCENT) / (1 - ZERO_DB_PERCENT)) * MAX_DB
}

export function masterDbToPercent(db: number): number {
  if (db <= MIN_DB) return 0
  if (db <= 0) return (db - MIN_DB) / -MIN_DB * MASTER_ZERO_DB_PERCENT
  return MASTER_ZERO_DB_PERCENT + (db / MAX_DB) * (1 - MASTER_ZERO_DB_PERCENT)
}

export function masterPercentToDb(percent: number): number {
  const p = clamp(percent, 0, 1)
  if (p <= 0) return MIN_DB
  if (p <= MASTER_ZERO_DB_PERCENT) return MIN_DB + (p / MASTER_ZERO_DB_PERCENT) * -MIN_DB
  return ((p - MASTER_ZERO_DB_PERCENT) / (1 - MASTER_ZERO_DB_PERCENT)) * MAX_DB
}

export function formatDb(db: number): string {
  if (db <= MIN_DB + 0.05) return "-∞ dB"
  const rounded = Math.abs(db) < 0.05 ? 0 : db
  return `${rounded >= 0 ? "+" : ""}${rounded.toFixed(1)} dB`
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds)
  const minutes = Math.floor(safe / 60)
  const secs = Math.floor(safe % 60)
  const tenths = Math.floor((safe * 10) % 10)
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`
}

export function formatBarsBeats(beats: number): string {
  const safe = Math.max(0, beats)
  const bar = Math.floor(safe / BEATS_PER_BAR) + 1
  const beat = Math.floor(safe % BEATS_PER_BAR) + 1
  const ticks = Math.floor((safe % 1) * 100)
  return `${bar}.${beat}.${String(ticks).padStart(2, "0")}`
}

export function createInitialDoc(): StudioDoc {
  return {
    name: "Untitled project",
    bpm: 120,
    keyRoot: 0,
    scale: "Major",
    masterVolumeDb: 0,
    pxPerBeat: BASE_PX_PER_BEAT,
    snap: true,
    metronome: false,
    metronomeSound: "sineburst",
    cycle: false,
    cycleStart: 0,
    cycleEnd: BEATS_PER_BAR,
    playhead: 0,
    selectedTrackId: "track-1",
    projectBars: 64,
    tracks: [
      {
        id: "track-1",
        name: "",
        color: TRACK_COLORS[1],
        kind: "voice",
        muted: false,
        solo: false,
        volumeDb: 0,
        pan: 0,
        reverb: 0,
        collapsed: false,
        regions: [],
        autopitch: { ...DEFAULT_AUTOPITCH_SETTINGS },
      },
    ],
    fx: DEFAULT_FX_LIBRARY,
  }
}

/** Clips from the retired sample song; saved copies of it must not linger as silent regions. */
const LEGACY_DEMO_BUFFER_PREFIX = "demo-"

/** Fills in AutoPitch defaults for projects saved before the effect existed. */
export function normalizeStudioDoc(doc: StudioDoc): StudioDoc {
  const scale: ScaleName = isAutoPitchScale(doc.scale)
    ? doc.scale
    : doc.scale === "Minor"
      ? "Minor"
      : "Major"
  const storedMetronomeSound: unknown = (doc as { metronomeSound?: unknown }).metronomeSound
  const storedFx = (doc as { fx?: unknown }).fx
  // Tracks resolve their FX preset from the library, so every project carries one.
  const fx = normalizeFxLibrary(storedFx) ?? DEFAULT_FX_LIBRARY
  return {
    ...doc,
    scale,
    metronomeSound: isMetronomeSound(storedMetronomeSound) ? storedMetronomeSound : "sineburst",
    fx,
    tracks: doc.tracks.map((track, index) => ({
      ...track,
      color: track.color ?? (index === 0 ? TRACK_COLORS[1] : TRACK_COLORS[(index - 1) % TRACK_COLORS.length]),
      autopitch: normalizeAutoPitchSettings((track as { autopitch?: unknown }).autopitch),
      regions: track.regions.filter((region) => !region.bufferId?.startsWith(LEGACY_DEMO_BUFFER_PREFIX)),
    })),
  }
}

export function createInitialState(doc?: StudioDoc): StudioState {
  return {
    doc: doc ? normalizeStudioDoc(doc) : createInitialDoc(),
    past: [],
    future: [],
    lastMergeKey: null,
  }
}

export type StudioAction =
  | { type: "REPLACE_DOC"; doc: StudioDoc }
  | { type: "SELECT_TRACK"; id: string }
  | { type: "SET_PLAYHEAD"; beats: number }
  | { type: "END_MERGE" }
  | { type: "ADD_TRACK"; id: string; name?: string; kind?: Track["kind"] }
  | { type: "DELETE_TRACK"; id: string }
  | { type: "DUPLICATE_TRACK"; id: string; newId: string; regionIds: string[] }
  | { type: "SET_TRACK_NAME"; id: string; name: string }
  | { type: "TOGGLE_MUTE"; id: string }
  | { type: "TOGGLE_SOLO"; id: string }
  | { type: "SET_TRACK_VOLUME"; id: string; db: number; mergeKey?: string }
  | { type: "SET_TRACK_PAN"; id: string; pan: number; mergeKey?: string }
  | { type: "SET_TRACK_REVERB"; id: string; reverb: number; mergeKey?: string }
  | {
      type: "SET_TRACK_AUTOPITCH"
      id: string
      patch: Partial<AutoPitchSettings>
      mergeKey?: string
    }
  | { type: "SET_TRACK_AUTOPITCH_PRESET"; id: string; presetId: string | null }
  | { type: "TOGGLE_COLLAPSE"; id: string }
  | { type: "ADD_REGION"; trackId: string; region: Region }
  | { type: "MOVE_REGION"; trackId: string; regionId: string; start: number; mergeKey?: string }
  | {
      type: "MOVE_REGION_TO_TRACK"
      fromTrackId: string
      toTrackId: string
      regionId: string
      start: number
    }
  | { type: "SET_TRACK_FX_PRESET"; id: string; presetId: string | null }
  | { type: "CLEAR_TRACK_FX_PRESETS"; presetIds: string[] }
  | {
      type: "RESIZE_REGION"
      trackId: string
      regionId: string
      start: number
      length: number
      mergeKey?: string
    }
  | { type: "RENAME_REGION"; trackId: string; regionId: string; name: string; mergeKey?: string }
  | { type: "DELETE_REGION"; trackId: string; regionId: string }
  | {
      type: "UPDATE_REGION"
      trackId: string
      regionId: string
      patch: Partial<Omit<Region, "id">>
      mergeKey?: string
    }
  | { type: "SET_BPM"; bpm: number }
  | { type: "SET_KEY"; root: number }
  | { type: "SET_SCALE"; scale: ScaleName }
  | { type: "SET_MASTER_VOLUME"; db: number; mergeKey?: string }
  | { type: "SET_FX_LIBRARY"; library: FxLibrary; mergeKey?: string }
  | { type: "SET_PROJECT_NAME"; name: string }
  | { type: "ZOOM"; dir: 1 | -1 | 0 }
  | { type: "TOGGLE_SNAP" }
  | { type: "TOGGLE_METRONOME" }
  | { type: "SET_METRONOME_SOUND"; sound: MetronomeSoundId }
  | { type: "TOGGLE_CYCLE" }
  | { type: "SET_CYCLE"; start: number; end: number; mergeKey?: string }
  | { type: "UNDO" }
  | { type: "REDO" };

function updateTrack(doc: StudioDoc, id: string, update: (track: Track) => Track): StudioDoc {
  let changed = false
  const tracks = doc.tracks.map((track) => {
    if (track.id !== id) return track
    const next = update(track)
    if (next !== track) changed = true
    return next
  })
  return changed ? { ...doc, tracks } : doc
}

function updateRegion(
  doc: StudioDoc,
  trackId: string,
  regionId: string,
  update: (region: Region) => Region,
): StudioDoc {
  return updateTrack(doc, trackId, (track) => {
    let changed = false
    const regions = track.regions.map((region) => {
      if (region.id !== regionId) return region
      const next = update(region)
      if (next !== region) changed = true
      return next
    })
    return changed ? { ...track, regions } : track
  })
}

function reduceDoc(doc: StudioDoc, action: StudioAction): StudioDoc {
  switch (action.type) {
    case "SET_FX_LIBRARY":
      return doc.fx === action.library ? doc : { ...doc, fx: action.library }
    case "SELECT_TRACK":
      return doc.selectedTrackId === action.id ? doc : { ...doc, selectedTrackId: action.id }
    case "SET_PLAYHEAD":
      if (Math.max(0, action.beats) === doc.playhead) return doc
      return { ...doc, playhead: Math.max(0, action.beats) }
    case "ADD_TRACK": {
      const track: Track = {
        id: action.id,
        name: action.name ?? "",
        color: TRACK_COLORS[Math.max(0, doc.tracks.length - 1) % TRACK_COLORS.length],
        kind: action.kind ?? "audio",
        muted: false,
        solo: false,
        volumeDb: 0,
        pan: 0,
        reverb: 0,
        collapsed: false,
        regions: [],
        autopitch: { ...DEFAULT_AUTOPITCH_SETTINGS },
      }
      return { ...doc, tracks: [...doc.tracks, track], selectedTrackId: action.id }
    }
    case "DELETE_TRACK": {
      if (doc.tracks.length === 0) return doc
      const index = doc.tracks.findIndex((track) => track.id === action.id)
      if (index === -1) return doc
      const tracks = doc.tracks.filter((track) => track.id !== action.id)
      const selectedTrackId =
        doc.selectedTrackId === action.id
          ? (tracks[Math.min(index, tracks.length - 1)]?.id ?? "")
          : doc.selectedTrackId
      return { ...doc, tracks, selectedTrackId }
    }
    case "DUPLICATE_TRACK": {
      const source = doc.tracks.find((track) => track.id === action.id)
      if (!source) return doc
      const copy: Track = {
        ...source,
        id: action.newId,
        color: TRACK_COLORS[Math.max(0, doc.tracks.length - 1) % TRACK_COLORS.length],
        regions: source.regions.map((region, i) => ({ ...region, id: action.regionIds[i] })),
      }
      const index = doc.tracks.findIndex((track) => track.id === action.id)
      const tracks = [...doc.tracks]
      tracks.splice(index + 1, 0, copy)
      return { ...doc, tracks, selectedTrackId: copy.id }
    }
    case "SET_TRACK_NAME":
      return updateTrack(doc, action.id, (track) =>
        track.name === action.name ? track : { ...track, name: action.name },
      )
    case "TOGGLE_MUTE":
      return updateTrack(doc, action.id, (track) => ({ ...track, muted: !track.muted }))
    case "TOGGLE_SOLO":
      return updateTrack(doc, action.id, (track) => ({ ...track, solo: !track.solo }))
    case "SET_TRACK_VOLUME":
      return updateTrack(doc, action.id, (track) =>
        track.volumeDb === action.db ? track : { ...track, volumeDb: action.db },
      )
    case "SET_TRACK_PAN":
      return updateTrack(doc, action.id, (track) =>
        track.pan === action.pan ? track : { ...track, pan: action.pan },
      )
    case "SET_TRACK_REVERB":
      return updateTrack(doc, action.id, (track) =>
        track.reverb === action.reverb ? track : { ...track, reverb: action.reverb },
      )
    case "SET_TRACK_AUTOPITCH":
      return updateTrack(doc, action.id, (track) => {
        const next = normalizeAutoPitchSettings({ ...track.autopitch, ...action.patch })
        return JSON.stringify(next) === JSON.stringify(track.autopitch)
          ? track
          : { ...track, autopitch: next }
      })
    case "SET_TRACK_AUTOPITCH_PRESET":
      return updateTrack(doc, action.id, (track) =>
        (track.autopitchPresetId ?? null) === action.presetId
          ? track
          : { ...track, autopitchPresetId: action.presetId },
      )
    case "TOGGLE_COLLAPSE":
      return updateTrack(doc, action.id, (track) => ({ ...track, collapsed: !track.collapsed }))
    case "ADD_REGION":
      return updateTrack(doc, action.trackId, (track) => ({
        ...track,
        regions: [...track.regions, action.region],
      }))
    case "MOVE_REGION":
      return updateRegion(doc, action.trackId, action.regionId, (region) =>
        region.start === action.start ? region : { ...region, start: Math.max(0, action.start) },
      )
    case "MOVE_REGION_TO_TRACK": {
      const start = Math.max(0, action.start)
      const toTrack = doc.tracks.find((track) => track.id === action.toTrackId)
      if (!toTrack) return doc
      if (action.fromTrackId === action.toTrackId) {
        return updateRegion(doc, action.fromTrackId, action.regionId, (region) =>
          region.start === start ? region : { ...region, start },
        )
      }
      const source = doc.tracks.find((track) => track.id === action.fromTrackId)
      const region = source?.regions.find((candidate) => candidate.id === action.regionId)
      if (!region) return doc
      const moved: Region = { ...region, start }
      return {
        ...doc,
        selectedTrackId: action.toTrackId,
        tracks: doc.tracks.map((track) => {
          if (track.id === action.fromTrackId) {
            return { ...track, regions: track.regions.filter((candidate) => candidate.id !== region.id) }
          }
          if (track.id === action.toTrackId) return { ...track, regions: [...track.regions, moved] }
          return track
        }),
      }
    }
    case "SET_TRACK_FX_PRESET":
      return updateTrack(doc, action.id, (track) =>
        (track.fxPresetId ?? null) === action.presetId ? track : { ...track, fxPresetId: action.presetId },
      )
    case "CLEAR_TRACK_FX_PRESETS": {
      let changed = false
      const tracks = doc.tracks.map((track) => {
        if (track.fxPresetId && action.presetIds.includes(track.fxPresetId)) {
          changed = true
          return { ...track, fxPresetId: null }
        }
        return track
      })
      return changed ? { ...doc, tracks } : doc
    }
    case "RESIZE_REGION":
      return updateRegion(doc, action.trackId, action.regionId, (region) => ({
        ...region,
        start: Math.max(0, action.start),
        length: Math.max(1 / BEATS_PER_BAR, action.length),
      }))
    case "RENAME_REGION":
      return updateRegion(doc, action.trackId, action.regionId, (region) =>
        region.name === action.name ? region : { ...region, name: action.name },
      )
    case "DELETE_REGION":
      return updateTrack(doc, action.trackId, (track) => {
        if (!track.regions.some((region) => region.id === action.regionId)) return track
        return {
          ...track,
          regions: track.regions
            .filter((region) => region.id !== action.regionId)
            .map((region) => (region.linkedTo === action.regionId ? { ...region, linkedTo: undefined } : region)),
        }
      })
    case "UPDATE_REGION":
      return updateRegion(doc, action.trackId, action.regionId, (region) => {
        const next = { ...region, ...action.patch, id: region.id }
        return JSON.stringify(next) === JSON.stringify(region) ? region : next
      })
    case "SET_BPM":
      return { ...doc, bpm: clamp(Math.round(action.bpm), 40, 240) }
    case "SET_KEY":
      return { ...doc, keyRoot: ((action.root % 12) + 12) % 12 }
    case "SET_SCALE":
      return { ...doc, scale: action.scale }
    case "SET_MASTER_VOLUME":
      return { ...doc, masterVolumeDb: clamp(action.db, MIN_DB, MAX_DB) }
    case "SET_PROJECT_NAME":
      return { ...doc, name: action.name }
    case "ZOOM": {
      const factor = action.dir === 0 ? 1 : action.dir > 0 ? 1.25 : 0.8
      const next =
        action.dir === 0 ? BASE_PX_PER_BEAT : clamp(doc.pxPerBeat * factor, MIN_PX_PER_BEAT, MAX_PX_PER_BEAT)
      return { ...doc, pxPerBeat: next }
    }
    case "TOGGLE_SNAP":
      return { ...doc, snap: !doc.snap }
    case "TOGGLE_METRONOME":
      return { ...doc, metronome: !doc.metronome }
    case "SET_METRONOME_SOUND":
      return doc.metronomeSound === action.sound ? doc : { ...doc, metronomeSound: action.sound }
    case "TOGGLE_CYCLE":
      return { ...doc, cycle: !doc.cycle }
    case "SET_CYCLE": {
      const start = clamp(Math.round(action.start * 4) / 4, 0, doc.projectBars * BEATS_PER_BAR)
      const end = clamp(Math.round(action.end * 4) / 4, start + 0.25, doc.projectBars * BEATS_PER_BAR)
      return { ...doc, cycleStart: start, cycleEnd: end }
    }
    default:
      return doc
  }
}

export function studioReducer(state: StudioState, action: StudioAction): StudioState {
  if (action.type === "REPLACE_DOC") {
    return {
      doc: action.doc,
      past: [...state.past.slice(-99), state.doc],
      future: [],
      lastMergeKey: null,
    }
  }
  if (action.type === "UNDO") {
    if (state.past.length === 0) return state
    const previous = state.past[state.past.length - 1]
    return {
      doc: previous,
      past: state.past.slice(0, -1),
      future: [state.doc, ...state.future],
      lastMergeKey: null,
    }
  }
  if (action.type === "REDO") {
    if (state.future.length === 0) return state
    const next = state.future[0]
    return {
      doc: next,
      past: [...state.past, state.doc],
      future: state.future.slice(1),
      lastMergeKey: null,
    }
  }
  if (action.type === "END_MERGE") {
    return state.lastMergeKey === null ? state : { ...state, lastMergeKey: null }
  }

  const nextDoc = reduceDoc(state.doc, action)
  if (nextDoc === state.doc) {
    if (action.type === "SELECT_TRACK") return state
    return state
  }

  const mergeKey = "mergeKey" in action ? (action.mergeKey ?? null) : null
  const noHistory =
    action.type === "SELECT_TRACK" ||
    action.type === "SET_PLAYHEAD" ||
    action.type === "SET_TRACK_AUTOPITCH_PRESET" ||
    action.type === "SET_TRACK_FX_PRESET" ||
    action.type === "CLEAR_TRACK_FX_PRESETS"

  if (noHistory) {
    return { ...state, doc: nextDoc }
  }

  if (mergeKey && mergeKey === state.lastMergeKey) {
    return { ...state, doc: nextDoc, future: [] }
  }

  return {
    doc: nextDoc,
    past: [...state.past.slice(-99), state.doc],
    future: [],
    lastMergeKey: mergeKey,
  }
}
