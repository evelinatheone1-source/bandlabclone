import { PitchDetector } from "pitchy"
import { frequencyToMidi, nearestScaleNote } from "./pitchCorrection"

export interface PitchContourFrame {
  timeSeconds: number
  midi: number | null
  confidence: number
}

export interface PitchNoteSegment {
  startSeconds: number
  endSeconds: number
  midi: number
  targetMidi: number
  confidence: number
  deviationCents: number
}

export interface PitchContour {
  sampleRate: number
  frameHopSeconds: number
  windowSize: number
  frames: PitchContourFrame[]
  notes: PitchNoteSegment[]
}

export interface PitchCorrectionTrack {
  targetMidi: Float32Array
  frameHopFrames: number
  /** Number of input frames required before the first complete detector window. */
  frameOffsetFrames: number
}

export interface PitchAnalysisOptions {
  tuningHz?: number
  minFrequency?: number
  maxFrequency?: number
  confidenceThreshold?: number
  minNoteDurationSeconds?: number
  maxGapSeconds?: number
  windowSize?: number
  hopSize?: number
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/** Groups stable voiced frames into note-like regions without treating vibrato as new notes. */
export function segmentPitchContour(
  frames: PitchContourFrame[],
  scalePitchClasses: number[],
  options: Pick<PitchAnalysisOptions, "confidenceThreshold" | "minNoteDurationSeconds" | "maxGapSeconds"> = {},
): PitchNoteSegment[] {
  const confidenceThreshold = options.confidenceThreshold ?? 0.55
  const minDuration = options.minNoteDurationSeconds ?? 0.065
  const maxGap = options.maxGapSeconds ?? 0.045
  const notes: PitchNoteSegment[] = []
  let active: PitchContourFrame[] = []
  let activeNote: number | null = null

  const flush = () => {
    if (active.length === 0 || activeNote === null) return
    const startSeconds = active[0].timeSeconds
    const endSeconds = active[active.length - 1].timeSeconds
    if (endSeconds - startSeconds < minDuration) {
      active = []
      activeNote = null
      return
    }
    const midi = median(active.map((frame) => frame.midi as number))
    const targetMidi = nearestScaleNote(midi, scalePitchClasses)
    const confidence = median(active.map((frame) => frame.confidence))
    notes.push({
      startSeconds,
      endSeconds,
      midi,
      targetMidi,
      confidence,
      deviationCents: (midi - targetMidi) * 100,
    })
    active = []
    activeNote = null
  }

  for (const frame of frames) {
    const voiced =
      frame.midi !== null &&
      Number.isFinite(frame.midi) &&
      Number.isFinite(frame.confidence) &&
      frame.confidence >= confidenceThreshold
    if (!voiced) {
      const gapStart = active[active.length - 1]?.timeSeconds
      if (gapStart === undefined || frame.timeSeconds - gapStart > maxGap) flush()
      continue
    }

    const note = Math.round(frame.midi as number)
    if (activeNote !== null && note !== activeNote) flush()
    if (activeNote === null) activeNote = note
    active.push(frame)
  }
  flush()
  return notes
}

/** Builds the note-target curve consumed by the offline AutoPitch AudioWorklet. */
export function createPitchCorrectionTrack(contour: PitchContour): PitchCorrectionTrack {
  const targetMidi = new Float32Array(contour.frames.length)
  targetMidi.fill(Number.NaN)
  let noteIndex = 0
  for (let i = 0; i < contour.frames.length; i++) {
    const time = contour.frames[i].timeSeconds
    while (noteIndex < contour.notes.length && contour.notes[noteIndex].endSeconds < time) {
      noteIndex += 1
    }
    const note = contour.notes[noteIndex]
    if (note && time >= note.startSeconds && time <= note.endSeconds) {
      targetMidi[i] = note.targetMidi
    }
  }
  return {
    targetMidi,
    frameHopFrames: Math.max(1, Math.round(contour.frameHopSeconds * contour.sampleRate)),
    frameOffsetFrames: contour.windowSize,
  }
}

/** Analyse mono PCM locally using Pitchy. Safe to call from a Web Worker. */
export function analyzeMonoAudio(
  mono: Float32Array,
  sampleRate: number,
  scalePitchClasses: number[],
  options: PitchAnalysisOptions = {},
): PitchContour {
  if (!(mono instanceof Float32Array) || mono.length === 0 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new Error("Pitch analysis requires non-empty Float32 PCM and a valid sample rate.")
  }
  const windowSize = options.windowSize ?? 2048
  const hopSize = options.hopSize ?? 256
  const tuningHz = options.tuningHz ?? 440
  const minFrequency = options.minFrequency ?? 65
  const maxFrequency = options.maxFrequency ?? 1200
  const confidenceThreshold = options.confidenceThreshold ?? 0.55
  if (windowSize < 512 || hopSize < 64 || hopSize > windowSize) {
    throw new Error("Pitch analysis window or hop size is invalid.")
  }
  if (!Number.isFinite(tuningHz) || tuningHz <= 0 || minFrequency <= 0 || maxFrequency <= minFrequency) {
    throw new Error("Pitch analysis frequency settings are invalid.")
  }

  const detector = PitchDetector.forFloat32Array(windowSize)
  detector.clarityThreshold = confidenceThreshold
  detector.minVolumeDecibels = -55
  const window = new Float32Array(windowSize)
  const frames: PitchContourFrame[] = []

  for (let start = 0; start < mono.length; start += hopSize) {
    window.fill(0)
    const available = Math.min(windowSize, mono.length - start)
    window.set(mono.subarray(start, start + available))
    let peak = 0
    for (let i = 0; i < available; i++) peak = Math.max(peak, Math.abs(window[i]))
    if (peak > 1) {
      const gain = 1 / peak
      for (let i = 0; i < windowSize; i++) window[i] *= gain
    }
    const [frequency, clarity] = detector.findPitch(window, sampleRate)
    const confidence = Number.isFinite(clarity) ? Math.max(0, Math.min(1, clarity)) : 0
    const valid =
      Number.isFinite(frequency) &&
      frequency >= minFrequency &&
      frequency <= maxFrequency &&
      confidence >= confidenceThreshold
    frames.push({
      timeSeconds: (start + Math.min(available, windowSize) / 2) / sampleRate,
      midi: valid ? frequencyToMidi(frequency, tuningHz) : null,
      confidence,
    })
    if (available < windowSize) break
  }

  return {
    sampleRate,
    frameHopSeconds: hopSize / sampleRate,
    windowSize,
    frames,
    notes: segmentPitchContour(frames, scalePitchClasses, options),
  }
}

/** Analyse a recorded mono/stereo AudioBuffer locally using Pitchy. */
export function analyzeAudioBuffer(
  input: AudioBuffer,
  scalePitchClasses: number[],
  options: PitchAnalysisOptions = {},
): PitchContour {
  if (!(input instanceof AudioBuffer) || input.length === 0) {
    throw new Error("Pitch analysis requires a non-empty AudioBuffer.")
  }
  if (input.numberOfChannels < 1 || input.numberOfChannels > 2) {
    throw new Error("Pitch analysis supports mono and stereo audio only.")
  }
  const mono = new Float32Array(input.length)
  const left = input.getChannelData(0)
  const right = input.numberOfChannels > 1 ? input.getChannelData(1) : null
  for (let i = 0; i < input.length; i++) {
    mono[i] = right ? (left[i] + right[i]) * 0.5 : left[i]
  }
  return analyzeMonoAudio(mono, input.sampleRate, scalePitchClasses, options)
}
