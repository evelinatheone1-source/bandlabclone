/**
 * Shared AutoPitch DSP. Runs unchanged inside the AudioWorklet and inside the offline mixdown:
 * YIN pitch detection on a 2x-decimated signal, scale snapping with note hysteresis, and a
 * phase-vocoder pitch shifter (time-stretch by the pitch ratio, then resample by the same ratio).
 *
 * The dry signal is delayed by exactly the vocoder latency and mixed back in, so bypass, power-off
 * and any DSP failure always keep the track audible and time-aligned.
 */

import {
  calculateCorrectionCents,
  centsToPitchRatio,
  frequencyToMidi,
  nearestScaleNote,
} from "./pitchCorrection"
import type { AutoPitchProcessorSettings } from "./types"

export const PITCH_FFT_SIZE = 1024
export const PITCH_HOP_SIZE = 256
/** Up to ±165 cents, enough for the widest gap in the supported scales (pentatonic, 150 cents). */
export const PITCH_MAX_RATIO = 1.1
/** Dry and wet are both delayed by one analysis frame plus one hop. */
export const PITCH_LATENCY_FRAMES = PITCH_FFT_SIZE + PITCH_HOP_SIZE

const RING_SIZE = 4096
const RING_MASK = RING_SIZE - 1
const BINS = PITCH_FFT_SIZE / 2 + 1
const STATUS_INTERVAL_FRAMES = 2048
const UNVOICED_HOLD_FRAMES = 4096
const NOTE_CHANGE_CONFIRMATIONS = 3

const DETECTION_SIZE = 1024
const DETECTION_WINDOW = 512
const DETECTION_HOP = 256
const YIN_THRESHOLD = 0.18
const YIN_VOICED_LIMIT = 0.38

const TWO_PI = Math.PI * 2
const HOP_OMEGA_SCALE = (TWO_PI * PITCH_HOP_SIZE) / PITCH_FFT_SIZE

export interface PitchDspSettings extends AutoPitchProcessorSettings {}

export interface PitchDspStatus {
  voiced: boolean
  confidence: number
  detectedMidi: number | null
  targetMidi: number | null
  cents: number | null
  shiftCents: number
  ratio: number
  inputPeakDb: number
  outputPeakDb: number
  latencyFrames: number
  processing: boolean
}

interface YinResult {
  frequency: number
  confidence: number
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

function gainToPeakDb(peak: number): number {
  if (peak <= 1e-6) return -100
  return Math.max(-100, Math.min(0, 20 * Math.log10(peak)))
}

function wrapPhase(value: number): number {
  return value - TWO_PI * Math.round(value / TWO_PI)
}

/** YIN detector: decimates high sample rates, then searches for the first normalized-difference dip. */
class YinDetector {
  readonly decimation: number
  readonly sampleRate: number
  readonly tauMin: number
  readonly tauMax: number
  readonly window: number

  private readonly ring = new Float32Array(DETECTION_SIZE)
  private readonly frame = new Float32Array(DETECTION_SIZE)
  private readonly difference: Float32Array
  private ringWrite = 0
  private filled = 0
  private hopCount = 0
  private accumulator = 0
  private accumulatorCount = 0

  constructor(sampleRate: number, minFrequency: number, maxFrequency: number) {
    this.sampleRate = sampleRate
    this.decimation = sampleRate > 60000 ? 4 : sampleRate >= 32000 ? 2 : 1
    const dsRate = sampleRate / this.decimation
    this.tauMin = Math.max(2, Math.floor(dsRate / Math.max(20, maxFrequency)))
    this.tauMax = Math.min(DETECTION_SIZE - DETECTION_WINDOW - 2, Math.ceil(dsRate / Math.max(20, minFrequency)))
    this.window = DETECTION_WINDOW
    this.difference = new Float32Array(this.tauMax + 2)
  }

  push(sample: number): boolean {
    this.accumulator += sample
    this.accumulatorCount += 1
    if (this.accumulatorCount < this.decimation) return false
    const decimated = this.accumulator / this.decimation
    this.accumulator = 0
    this.accumulatorCount = 0

    this.ring[this.ringWrite] = decimated
    this.ringWrite = (this.ringWrite + 1) % DETECTION_SIZE
    if (this.filled < DETECTION_SIZE) this.filled += 1
    this.hopCount += 1
    if (this.hopCount < DETECTION_HOP || this.filled < DETECTION_SIZE) return false
    this.hopCount = 0
    return true
  }

  detect(): YinResult | null {
    const frame = this.frame
    const ring = this.ring
    const size = DETECTION_SIZE
    const start = this.ringWrite
    for (let i = 0; i < size; i++) frame[i] = ring[(start + i) % size]

    const window = this.window
    const tauMin = this.tauMin
    const tauMax = this.tauMax
    if (tauMax <= tauMin + 1) return null
    const difference = this.difference

    difference[0] = 0
    for (let tau = 1; tau <= tauMax; tau++) {
      let sum = 0
      for (let j = 0; j < window; j++) {
        const delta = frame[j] - frame[j + tau]
        sum += delta * delta
      }
      difference[tau] = sum
    }

    let running = 0
    difference[0] = 1
    for (let tau = 1; tau <= tauMax; tau++) {
      running += difference[tau]
      difference[tau] = running > 1e-12 ? (difference[tau] * tau) / running : 1
    }

    let tauEstimate = -1
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (difference[tau] < YIN_THRESHOLD) {
        while (tau + 1 <= tauMax && difference[tau + 1] < difference[tau]) tau++
        tauEstimate = tau
        break
      }
    }
    if (tauEstimate < 0) {
      let best = YIN_VOICED_LIMIT
      for (let tau = tauMin; tau <= tauMax; tau++) {
        if (difference[tau] < best) {
          best = difference[tau]
          tauEstimate = tau
        }
      }
      if (tauEstimate < 0) return null
    }

    const score = difference[tauEstimate]
    if (score > YIN_VOICED_LIMIT) return null

    let refinedTau = tauEstimate
    if (tauEstimate > tauMin && tauEstimate < tauMax) {
      const before = difference[tauEstimate - 1]
      const current = difference[tauEstimate]
      const after = difference[tauEstimate + 1]
      const denominator = 2 * (2 * current - before - after)
      if (Math.abs(denominator) > 1e-12) refinedTau += (after - before) / denominator
    }
    if (!Number.isFinite(refinedTau) || refinedTau <= 0) return null
    const frequency = this.sampleRate / this.decimation / refinedTau
    return { frequency, confidence: Math.max(0, Math.min(1, 1 - score)) }
  }
}

const FFT_SIZE = PITCH_FFT_SIZE
const HALF_SIZE = FFT_SIZE / 2

export class PitchCorrectionCore {
  readonly channels: 1 | 2
  readonly sampleRate: number
  readonly latencyFrames = PITCH_LATENCY_FRAMES

  private settings: PitchDspSettings
  private detector: YinDetector

  // Input history, stretched-signal overlap-add ring, and stream counters.
  private readonly ringL = new Float32Array(RING_SIZE)
  private readonly ringR = new Float32Array(RING_SIZE)
  private readonly synthL = new Float32Array(RING_SIZE)
  private readonly synthR = new Float32Array(RING_SIZE)
  private writeIndex = 0
  private outCount = 0
  /** Position in the time-stretched signal where the next vocoder frame is overlap-added. */
  private synthCursor = 0
  /** Fractional read position in the stretched signal, advanced by the pitch ratio per sample. */
  private readCursor = 0

  // Phase vocoder state.
  private readonly window = new Float32Array(FFT_SIZE)
  private readonly fftRe = new Float32Array(FFT_SIZE)
  private readonly fftIm = new Float32Array(FFT_SIZE)
  private readonly magnitude = new Float32Array(BINS)
  private readonly phase = new Float32Array(BINS)
  private readonly previousPhase = new Float32Array(BINS)
  private readonly previousSidePhase = new Float32Array(BINS)
  private readonly phaseDeviation = new Float32Array(BINS)
  private readonly sumPhase = new Float32Array(BINS)
  private readonly sumPhaseSide = new Float32Array(BINS)
  private readonly outRe = new Float32Array(FFT_SIZE)
  private readonly outIm = new Float32Array(FFT_SIZE)
  private readonly cosTable = new Float32Array(HALF_SIZE)
  private readonly sinTable = new Float32Array(HALF_SIZE)
  private readonly bitReverse = new Uint16Array(FFT_SIZE)
  private phasesReady = false

  private ratio = 1
  private targetRatio = 1
  private ratioAlpha = 0.0004
  private inputGain = 1
  private outputGain = 1
  private wetMix = 0
  private envelope = 0
  private envelopeDecay = 0.999

  private pitchHistory = new Float32Array(3)
  private pitchHistoryCount = 0
  private pitchHistoryWrite = 0
  private smoothedMidi: number | null = null
  private stableMidi: number | null = null
  private pendingMidi: number | null = null
  private pendingCount = 0
  private targetMidi: number | null = null
  private lastVoicedFrame = -1_000_000
  private lastConfidence = 0

  private statusFrames = 0
  private statusInputPeak = 0
  private statusOutputPeak = 0

  constructor(sampleRate: number, channels: 1 | 2, settings: PitchDspSettings) {
    this.sampleRate = sampleRate
    this.channels = channels
    this.settings = { ...settings }
    this.detector = this.createDetector(this.settings)
    for (let i = 0; i < FFT_SIZE; i++) {
      // sqrt-Hann analysis and synthesis windows; Hann squared-sums to 2 at 75% overlap.
      this.window[i] = Math.sqrt(0.5 - 0.5 * Math.cos((TWO_PI * i) / FFT_SIZE))
    }
    for (let i = 0; i < HALF_SIZE; i++) {
      this.cosTable[i] = Math.cos((TWO_PI * i) / FFT_SIZE)
      this.sinTable[i] = Math.sin((TWO_PI * i) / FFT_SIZE)
    }
    let bits = 0
    while (1 << bits < FFT_SIZE) bits++
    for (let i = 0; i < FFT_SIZE; i++) {
      let value = i
      let reversed = 0
      for (let b = 0; b < bits; b++) {
        reversed = (reversed << 1) | (value & 1)
        value >>= 1
      }
      this.bitReverse[i] = reversed
    }
    this.inputGain = dbToGain(settings.inputGainDb)
    this.outputGain = dbToGain(settings.outputGainDb)
    this.envelopeDecay = Math.pow(0.999, sampleRate / 44100)
    this.wetMix = this.wantedWetMix()
    this.updateRatioSmoothing()
  }

  private createDetector(settings: PitchDspSettings): YinDetector {
    return new YinDetector(this.sampleRate, settings.minFrequency, settings.maxFrequency)
  }

  private wantedWetMix(): number {
    if (!this.settings.powered || this.settings.bypass) return 0
    return Math.min(1, Math.max(0, this.settings.dryWet))
  }

  private updateRatioSmoothing() {
    const speed = Math.min(1, Math.max(0, this.settings.speed))
    const tau = 0.25 * Math.pow(0.08, speed)
    this.ratioAlpha = 1 - Math.exp(-1 / (Math.max(0.005, tau) * this.sampleRate))
  }

  get processing(): boolean {
    return this.wantedWetMix() > 0
  }

  setSettings(next: PitchDspSettings) {
    const previous = this.settings
    this.settings = { ...previous, ...next }
    this.updateRatioSmoothing()
    if (
      previous.minFrequency !== this.settings.minFrequency ||
      previous.maxFrequency !== this.settings.maxFrequency
    ) {
      this.detector = this.createDetector(this.settings)
    }
    if (previous.powered !== this.settings.powered || previous.bypass !== this.settings.bypass) {
      this.pitchHistoryCount = 0
      this.pitchHistoryWrite = 0
      this.smoothedMidi = null
      this.stableMidi = null
      this.pendingMidi = null
      this.pendingCount = 0
      this.targetMidi = null
      if (!this.settings.powered || this.settings.bypass) this.targetRatio = 1
    }
  }

  reset() {
    this.ringL.fill(0)
    this.ringR.fill(0)
    this.synthL.fill(0)
    this.synthR.fill(0)
    this.writeIndex = 0
    this.outCount = 0
    this.synthCursor = 0
    this.readCursor = 0
    this.phasesReady = false
    this.ratio = 1
    this.targetRatio = 1
    this.pitchHistoryCount = 0
    this.pitchHistoryWrite = 0
    this.smoothedMidi = null
    this.stableMidi = null
    this.pendingMidi = null
    this.pendingCount = 0
    this.targetMidi = null
    this.lastVoicedFrame = -1_000_000
    this.statusFrames = 0
    this.statusInputPeak = 0
    this.statusOutputPeak = 0
    this.detector = this.createDetector(this.settings)
  }

  private handleDetection(result: YinResult | null) {
    const s = this.settings
    const powered = s.powered && !s.bypass
    if (!powered || !result) {
      this.pendingMidi = null
      this.pendingCount = 0
      return
    }
    this.lastConfidence = result.confidence
    const volumeGate = dbToGain(s.minVolumeDb)
    if (this.envelope < volumeGate) return
    if (result.confidence < s.clarityThreshold) return
    if (result.frequency < s.minFrequency || result.frequency > s.maxFrequency) return

    let midi = frequencyToMidi(result.frequency, s.tuningHz)
    if (!Number.isFinite(midi) || midi < 24 || midi > 108) return

    this.pitchHistory[this.pitchHistoryWrite] = midi
    this.pitchHistoryWrite = (this.pitchHistoryWrite + 1) % 3
    this.pitchHistoryCount = Math.min(3, this.pitchHistoryCount + 1)
    if (this.pitchHistoryCount === 3) {
      const a = this.pitchHistory[0]
      const b = this.pitchHistory[1]
      const c = this.pitchHistory[2]
      midi = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
    }

    let accept = false
    if (this.stableMidi === null) {
      this.stableMidi = midi
      accept = true
    } else if (Math.abs(midi - this.stableMidi) <= 0.8) {
      accept = true
    } else {
      if (this.pendingMidi !== null && Math.abs(midi - this.pendingMidi) <= 0.6) {
        this.pendingCount += 1
      } else {
        this.pendingMidi = midi
        this.pendingCount = 1
      }
      if (this.pendingCount >= NOTE_CHANGE_CONFIRMATIONS) {
        this.stableMidi = midi
        this.pendingMidi = null
        this.pendingCount = 0
        this.smoothedMidi = null
        this.targetMidi = null
        accept = true
      }
    }
    if (!accept) return

    midi = Math.min(this.stableMidi + 1.5, Math.max(this.stableMidi - 1.5, midi))
    this.smoothedMidi = this.smoothedMidi === null ? midi : this.smoothedMidi + (midi - this.smoothedMidi) * 0.4
    this.lastVoicedFrame = this.outCount

    const scale = s.scalePitchClasses.length ? s.scalePitchClasses : [0, 2, 4, 5, 7, 9, 11]
    const noteMidi = this.smoothedMidi
    const candidate = nearestScaleNote(noteMidi, scale)
    if (this.targetMidi === null) {
      this.targetMidi = candidate
    } else if (candidate !== this.targetMidi) {
      const targetClass = ((this.targetMidi % 12) + 12) % 12
      const targetAllowed = scale.some((pitchClass) => ((pitchClass % 12) + 12) % 12 === targetClass)
      const currentDistance = Math.abs(noteMidi - this.targetMidi)
      const candidateDistance = Math.abs(noteMidi - candidate)
      if (!targetAllowed || candidateDistance + 0.06 < currentDistance) this.targetMidi = candidate
    }

    const amount = Math.min(1, Math.max(0, s.amount))
    const humanize = Math.min(1, Math.max(0, s.humanize))
    const cents = calculateCorrectionCents(noteMidi, this.targetMidi, amount, humanize)
    const clampedCents = Math.max(-165, Math.min(165, cents))
    this.targetRatio = centsToPitchRatio(clampedCents)
  }

  /** In-place radix-2 FFT. `inverse` uses the conjugate twiddles and does not scale. */
  private fft(re: Float32Array, im: Float32Array, inverse: boolean) {
    const n = FFT_SIZE
    const reverse = this.bitReverse
    for (let i = 0; i < n; i++) {
      const j = reverse[i]
      if (j > i) {
        const tr = re[i]
        re[i] = re[j]
        re[j] = tr
        const ti = im[i]
        im[i] = im[j]
        im[j] = ti
      }
    }
    const cosTable = this.cosTable
    const sinTable = this.sinTable
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1
      const tableStep = n / size
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const tableIndex = k * tableStep
          const wr = cosTable[tableIndex]
          const wi = inverse ? sinTable[tableIndex] : -sinTable[tableIndex]
          const a = start + k
          const b = a + half
          const xr = re[b] * wr - im[b] * wi
          const xi = re[b] * wi + im[b] * wr
          re[b] = re[a] - xr
          im[b] = im[a] - xi
          re[a] += xr
          im[a] += xi
        }
      }
    }
  }

  /**
   * One STFT frame. Phases advance by `ratio` times the measured instantaneous frequency, which
   * time-stretches the signal by the pitch ratio; playback reads that stretched ring at the same
   * ratio, which transposes it without changing duration.
   */
  private processFrame() {
    const n = FFT_SIZE
    const re = this.fftRe
    const im = this.fftIm
    const window = this.window
    const ringL = this.ringL
    const ringR = this.ringR
    const startIndex = (this.writeIndex - (n - 1)) & RING_MASK
    const ratio = Math.min(PITCH_MAX_RATIO, Math.max(1 / PITCH_MAX_RATIO, this.ratio))

    for (let i = 0; i < n; i++) {
      const index = (startIndex + i) & RING_MASK
      re[i] = ringL[index] * window[i]
      im[i] = 0
    }
    this.fft(re, im, false)

    const magnitude = this.magnitude
    const phase = this.phase
    const previousPhase = this.previousPhase
    const deviation = this.phaseDeviation
    const sumPhase = this.sumPhase
    for (let k = 0; k < BINS; k++) {
      magnitude[k] = Math.hypot(re[k], im[k])
      phase[k] = Math.atan2(im[k], re[k])
    }

    const first = !this.phasesReady
    for (let k = 0; k < BINS; k++) {
      deviation[k] = first ? 0 : wrapPhase(phase[k] - previousPhase[k] - k * HOP_OMEGA_SCALE)
    }

    const outRe = this.outRe
    const outIm = this.outIm
    outRe.fill(0)
    outIm.fill(0)
    outRe[0] = magnitude[0]
    for (let k = 1; k < HALF_SIZE; k++) {
      sumPhase[k] = first
        ? phase[k]
        : wrapPhase(sumPhase[k] + ratio * (k * HOP_OMEGA_SCALE + deviation[k]))
      outRe[k] = magnitude[k] * Math.cos(sumPhase[k])
      outIm[k] = magnitude[k] * Math.sin(sumPhase[k])
    }
    for (let k = 1; k < HALF_SIZE; k++) {
      outRe[n - k] = outRe[k]
      outIm[n - k] = -outIm[k]
    }
    for (let k = 0; k < BINS; k++) previousPhase[k] = phase[k]
    this.phasesReady = true

    this.fft(outRe, outIm, true)

    // sqrt-Hann analysis × sqrt-Hann synthesis; the 75%-overlap sum is 2.
    const scale = 0.5 / n
    const synthStart = Math.round(this.synthCursor) & RING_MASK
    const synthL = this.synthL
    const synthR = this.synthR
    for (let i = 0; i < n; i++) {
      const index = (synthStart + i) & RING_MASK
      const value = outRe[i] * scale * window[i]
      synthL[index] += value
      synthR[index] += value
    }

    // Stereo side content (R - L) is stretched with its own phase history and added back around the mid.
    if (this.channels === 2) {
      for (let i = 0; i < n; i++) {
        const index = (startIndex + i) & RING_MASK
        re[i] = (ringR[index] - ringL[index]) * window[i]
        im[i] = 0
      }
      this.fft(re, im, false)
      for (let k = 0; k < BINS; k++) {
        magnitude[k] = Math.hypot(re[k], im[k])
        phase[k] = Math.atan2(im[k], re[k])
      }
      const previousSidePhase = this.previousSidePhase
      for (let k = 0; k < BINS; k++) {
        deviation[k] = first ? 0 : wrapPhase(phase[k] - previousSidePhase[k] - k * HOP_OMEGA_SCALE)
      }
      outRe.fill(0)
      outIm.fill(0)
      outRe[0] = magnitude[0]
      const sumPhaseSide = this.sumPhaseSide
      for (let k = 1; k < HALF_SIZE; k++) {
        sumPhaseSide[k] = first
          ? phase[k]
          : wrapPhase(sumPhaseSide[k] + ratio * (k * HOP_OMEGA_SCALE + deviation[k]))
        outRe[k] = magnitude[k] * Math.cos(sumPhaseSide[k])
        outIm[k] = magnitude[k] * Math.sin(sumPhaseSide[k])
      }
      for (let k = 1; k < HALF_SIZE; k++) {
        outRe[n - k] = outRe[k]
        outIm[n - k] = -outIm[k]
      }
      for (let k = 0; k < BINS; k++) previousSidePhase[k] = phase[k]
      this.fft(outRe, outIm, true)
      for (let i = 0; i < n; i++) {
        const index = (synthStart + i) & RING_MASK
        synthR[index] += outRe[i] * scale * window[i]
      }
    }

    this.synthCursor += ratio * PITCH_HOP_SIZE
    if (this.synthCursor >= RING_SIZE) this.synthCursor -= RING_SIZE
  }

  private readStretched(): [number, number] {
    const read = this.readCursor
    const indexA = Math.floor(read) & RING_MASK
    const indexB = (indexA + 1) & RING_MASK
    const frac = read - Math.floor(read)
    const l = this.synthL[indexA] + (this.synthL[indexB] - this.synthL[indexA]) * frac
    const r = this.synthR[indexA] + (this.synthR[indexB] - this.synthR[indexA]) * frac
    return [l, r]
  }

  processBlock(input: Float32Array[], output: Float32Array[], frames: number): void {
    const inL = input[0]
    const inR = this.channels === 2 ? (input[1] ?? inL) : inL
    const outL = output[0]
    const outR = output[1] ?? outL
    const ringL = this.ringL
    const ringR = this.ringR
    const s = this.settings

    const targetWet = this.wantedWetMix()
    const wetMixStep = (targetWet - this.wetMix) / Math.max(1, frames)
    const targetInputGain = dbToGain(s.inputGainDb)
    const targetOutputGain = dbToGain(s.outputGainDb)
    const inputGainStep = (targetInputGain - this.inputGain) / Math.max(1, frames)
    const outputGainStep = (targetOutputGain - this.outputGain) / Math.max(1, frames)

    for (let i = 0; i < frames; i++) {
      const gainIn = this.inputGain + inputGainStep * i
      const xL = (inL[i] ?? 0) * gainIn
      const xR = this.channels === 2 ? (inR[i] ?? 0) * gainIn : xL

      ringL[this.writeIndex] = xL
      ringR[this.writeIndex] = xR

      const magnitudeIn = xL < 0 ? -xL : xL
      if (magnitudeIn > this.envelope) this.envelope = magnitudeIn
      else this.envelope *= this.envelopeDecay
      if (magnitudeIn > this.statusInputPeak) this.statusInputPeak = magnitudeIn

      if (this.detector.push(xL)) this.handleDetection(this.detector.detect())

      const time = this.outCount
      if (time >= FFT_SIZE - 1 && (time - (FFT_SIZE - 1)) % PITCH_HOP_SIZE === 0) {
        this.processFrame()
      }
      this.outCount += 1

      if (this.outCount - this.lastVoicedFrame > UNVOICED_HOLD_FRAMES) {
        if (this.stableMidi !== null) {
          this.stableMidi = null
          this.smoothedMidi = null
          this.targetMidi = null
        }
        this.targetRatio = 1
      }
      this.ratio += (this.targetRatio - this.ratio) * this.ratioAlpha

      let wetL = 0
      let wetR = 0
      if (time >= PITCH_LATENCY_FRAMES) {
        const stretched = this.readStretched()
        wetL = stretched[0]
        wetR = stretched[1]
        const previousRead = this.readCursor
        this.readCursor += Math.min(PITCH_MAX_RATIO, Math.max(1 / PITCH_MAX_RATIO, this.ratio))
        if (this.readCursor >= RING_SIZE) this.readCursor -= RING_SIZE
        // A stretched sample is never read again once the cursor crosses it. Zero it so the next
        // lap's frames overlap-add onto silence instead of onto last lap's leftovers.
        if (Math.floor(this.readCursor) !== Math.floor(previousRead) || this.readCursor < previousRead) {
          const consumed = Math.floor(previousRead) & RING_MASK
          this.synthL[consumed] = 0
          this.synthR[consumed] = 0
        }
      }

      const dryIndex = (this.writeIndex - PITCH_LATENCY_FRAMES) & RING_MASK
      const dryL = ringL[dryIndex]
      const dryR = ringR[dryIndex]
      const mix = this.wetMix + wetMixStep * i
      const gainOut = this.outputGain + outputGainStep * i
      const yL = (wetL * mix + dryL * (1 - mix)) * gainOut
      const yR = (wetR * mix + dryR * (1 - mix)) * gainOut
      outL[i] = yL
      if (output.length > 1) outR[i] = yR
      if (this.channels === 1 && output.length > 1) outR[i] = yL

      const magnitudeOut = yL < 0 ? -yL : yL
      if (magnitudeOut > this.statusOutputPeak) this.statusOutputPeak = magnitudeOut

      this.writeIndex = (this.writeIndex + 1) & RING_MASK
    }

    this.inputGain = targetInputGain
    this.outputGain = targetOutputGain
    this.wetMix = targetWet
    this.statusFrames += frames
  }

  get statusReady(): boolean {
    return this.statusFrames >= STATUS_INTERVAL_FRAMES
  }

  /** Snapshot for the UI, then clears the peak meters for the next interval. */
  takeStatus(): PitchDspStatus {
    const status = this.getStatus()
    this.statusFrames = 0
    this.statusInputPeak = 0
    this.statusOutputPeak = 0
    return status
  }

  getStatus(): PitchDspStatus {
    const voiced =
      this.smoothedMidi !== null &&
      this.outCount - this.lastVoicedFrame <= UNVOICED_HOLD_FRAMES
    return {
      voiced,
      confidence: this.lastConfidence,
      detectedMidi: voiced ? this.smoothedMidi : null,
      targetMidi: voiced ? this.targetMidi : null,
      cents:
        voiced && this.smoothedMidi !== null && this.targetMidi !== null
          ? (this.smoothedMidi - this.targetMidi) * 100
          : null,
      shiftCents: Math.log2(this.ratio) * 1200,
      ratio: this.ratio,
      inputPeakDb: gainToPeakDb(this.statusInputPeak),
      outputPeakDb: gainToPeakDb(this.statusOutputPeak),
      latencyFrames: PITCH_LATENCY_FRAMES,
      processing: this.processing,
    }
  }
}
