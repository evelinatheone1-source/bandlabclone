/**
 * Souflee Studio AutoPitch AudioWorklet.
 *
 * Runs entirely on the audio thread:
 *   input -> gain -> Pitchy 4 (F0 detection + hysteresis) -> scale target ->
 *   smoothed correction ratio -> Rubber Band LiveShifter (WASM) -> gain -> output
 *
 * Source file. It is bundled to public/wasm/auto-pitch.worklet.js by
 * scripts/build-autopitch-worklet.mjs (pnpm audio:worklet) and loaded with
 * audioContext.audioWorklet.addModule().
 */

import { PitchDetector } from "pitchy"
import createRubberBandModule from "../../../../public/wasm/rubberband.js"
import { centsToPitchRatio, frequencyToMidi, nearestScaleNote } from "../pitchCorrection"
import { calculateAdaptiveCorrectionCents } from "../AdaptivePitchController"
import { RubberBandAdapter } from "../rubberband/RubberBandAdapter"
import type {
  AutoPitchProcessorSettings,
  AutoPitchWorkletInMessage,
  AutoPitchWorkletOutMessage,
  AutoPitchWorkletStatus,
} from "../types"

declare const sampleRate: number

interface WorkletProcessorOptions {
  processorOptions?: {
    channels?: number
    mode?: "mic" | "insert"
  }
}

declare class AudioWorkletProcessor {
  readonly port: MessagePort
  constructor(options?: WorkletProcessorOptions)
  process(
    inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<string, Float32Array>,
  ): boolean
}

declare function registerProcessor(name: string, processorCtor: unknown): void

const PROCESSOR_NAME = "souflee-auto-pitch"

const DETECTION_WINDOW = 2048
const DETECTION_HOP = 512
const MAX_QUANTUM = 512
const DRY_RING_FRAMES = 8192
const STATUS_INTERVAL_FRAMES = 2048
const RECORD_CHUNK_FRAMES = 4096
/** Audio is considered unvoiced only after this much continuous silence. */
const UNVOICED_HOLD_MS = 130
/** Minimum time a new note must be stable before the target follows it. */
const NOTE_CHANGE_CONFIRMATIONS = 3

const DEFAULT_SETTINGS: AutoPitchProcessorSettings = {
  powered: false,
  bypass: false,
  amount: 1,
  speed: 0.6,
  humanize: 0.15,
  formantPreserved: true,
  tuningHz: 440,
  inputGainDb: 0,
  outputGainDb: 0,
  dryWet: 1,
  scalePitchClasses: [0, 2, 4, 5, 7, 9, 11],
  minFrequency: 85,
  maxFrequency: 800,
  minVolumeDb: -45,
  clarityThreshold: 0.85,
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

function gainToPeakDb(peak: number): number {
  if (peak <= 1e-6) return -100
  return Math.max(-100, Math.min(0, 20 * Math.log10(peak)))
}

class AutoPitchProcessor extends AudioWorkletProcessor {
  private readonly channels: number
  private readonly insertMode: boolean

  private adapter: RubberBandAdapter | null = null
  private initializing = false
  private initError: string | null = null

  private settings: AutoPitchProcessorSettings = DEFAULT_SETTINGS
  private processedOnce = false
  private appliedFormant: boolean | null = null

  private readonly detector = PitchDetector.forFloat32Array(DETECTION_WINDOW)
  private readonly pitchHistory = new Float32Array(3)
  private pitchHistoryCount = 0
  private pitchHistoryWrite = 0
  private lastClarity = 0
  private readonly detectionRing = new Float32Array(DETECTION_WINDOW)
  private readonly detectionWindow = new Float32Array(DETECTION_WINDOW)
  private detectionWrite = 0
  private hopCounter = 0

  private smoothedMidi: number | null = null
  private stableMidi: number | null = null
  private pendingMidi: number | null = null
  private pendingCount = 0
  private targetMidi: number | null = null
  private lastVoicedFrame = -1_000_000
  private analysisTargetMidi: Float32Array | null = null
  private analysisFrameHopFrames = DETECTION_HOP
  private analysisFrameOffsetFrames = DETECTION_WINDOW

  private targetRatio = 1
  private currentRatio = 1
  private ratioAlpha = 0.001

  private frameCounter = 0
  private inputGain = 1
  private outputGain = 1
  private targetInputGain = 1
  private targetOutputGain = 1

  private readonly dryRings: Float32Array[]
  private dryWrite = 0
  private readonly dryScratch = new Float32Array(MAX_QUANTUM)
  private readonly dryScratchR = new Float32Array(MAX_QUANTUM)
  private readonly interleavedInput: Float32Array
  private readonly interleavedWet: Float32Array

  private statusFrames = 0
  private statusInputPeak = 0
  private statusOutputPeak = 0

  private recording = false
  private recordBuffer = new Float32Array(RECORD_CHUNK_FRAMES)
  private recordFill = 0

  constructor(options?: WorkletProcessorOptions) {
    super(options)
    const opts = options?.processorOptions ?? {}
    this.channels = opts.channels === 2 ? 2 : 1
    this.insertMode = opts.mode === "insert"
    this.dryRings = Array.from({ length: this.channels }, () => new Float32Array(DRY_RING_FRAMES))
    this.interleavedInput = new Float32Array(MAX_QUANTUM * this.channels)
    this.interleavedWet = new Float32Array(MAX_QUANTUM * this.channels)
    this.port.onmessage = (event: MessageEvent<AutoPitchWorkletInMessage>) => this.handleMessage(event.data)
  }

  private post(message: AutoPitchWorkletOutMessage) {
    this.port.postMessage(message)
  }

  private handleMessage(message: AutoPitchWorkletInMessage) {
    if (!message || typeof message !== "object") return
    switch (message.type) {
      case "init":
        void this.initializeWasm(message.wasmBinary)
        break
      case "settings":
        this.applySettings(message.settings)
        break
      case "analysis-track":
        if (message.targetMidi instanceof Float32Array && message.targetMidi.length > 0) {
          this.analysisTargetMidi = message.targetMidi
          this.analysisFrameHopFrames = Math.max(1, Math.floor(message.frameHopFrames))
          this.analysisFrameOffsetFrames = Math.max(0, Math.floor(message.frameOffsetFrames))
        }
        break
      case "reset":
        this.adapter?.reset()
        break
      case "record-start":
        this.recording = true
        this.recordBuffer = new Float32Array(RECORD_CHUNK_FRAMES)
        this.recordFill = 0
        break
      case "record-stop":
        this.recording = false
        this.flushRecording()
        break
      default:
        break
    }
  }

  private applySettings(next: AutoPitchProcessorSettings) {
    if (!next || typeof next !== "object") return
    const previous = this.settings
    this.settings = { ...previous, ...next }
    this.targetInputGain = dbToGain(this.settings.inputGainDb)
    this.targetOutputGain = dbToGain(this.settings.outputGainDb)

    // Speed controls how quickly the ratio glides to a new correction target.
    const speed = Math.min(1, Math.max(0, this.settings.speed))
    const tau = 0.25 * Math.pow(0.08, speed)
    this.ratioAlpha = 1 - Math.exp(-1 / (tau * sampleRate))

    if (this.adapter && this.appliedFormant !== this.settings.formantPreserved) {
      this.adapter.setFormantPreserved(this.settings.formantPreserved)
      this.appliedFormant = this.settings.formantPreserved
    }

    if (previous.powered !== this.settings.powered || previous.bypass !== this.settings.bypass) {
      // Restart cleanly when the insert is switched in.
      if (this.settings.powered && !this.settings.bypass) this.adapter?.reset()
      this.smoothedMidi = null
      this.stableMidi = null
      this.targetMidi = null
      this.pendingMidi = null
      this.pendingCount = 0
      this.pitchHistoryCount = 0
      this.pitchHistoryWrite = 0
    }
  }

  private async initializeWasm(wasmBinary: ArrayBuffer) {
    if (this.initializing || this.adapter) return
    this.initializing = true
    try {
      if (typeof wasmBinary !== "object" || !(wasmBinary instanceof ArrayBuffer)) {
        throw new Error("Rubber Band WASM binary was not provided")
      }
      // Emscripten's web environment probe checks for `window`; the
      // AudioWorkletGlobalScope has none, so expose it before instantiation.
      const scope = globalThis as unknown as { window?: unknown }
      if (typeof scope.window === "undefined") {
        scope.window = globalThis
      }
      const module = await createRubberBandModule({
        wasmBinary,
        locateFile: (path: string) => `/wasm/${path}`,
        print: () => {},
        printErr: () => {},
      })
      const adapter = new RubberBandAdapter(module, sampleRate, this.channels)
      adapter.setFormantPreserved(this.settings.formantPreserved)
      this.appliedFormant = this.settings.formantPreserved
      adapter.setPitchRatio(1)
      this.adapter = adapter
      this.processedOnce = false
      this.post({
        type: "ready",
        blockSize: adapter.blockSize,
        latencyFrames: adapter.latencyFrames,
        sampleRate,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.initError = message
      this.post({ type: "error", message })
    } finally {
      this.initializing = false
    }
  }

  private get processing(): boolean {
    return !!this.adapter && this.settings.powered && !this.settings.bypass
  }

  private runDetection(frameEndFrame = this.frameCounter) {
    const ring = this.detectionRing
    const window = this.detectionWindow
    const start = this.detectionWrite
    let peak = 0
    for (let i = 0; i < DETECTION_WINDOW; i++) {
      const value = ring[(start + i) % DETECTION_WINDOW]
      window[i] = value
      const magnitude = value < 0 ? -value : value
      if (magnitude > peak) peak = magnitude
    }
    // Pitchy expects amplitudes within [-1, 1]; scale loud inputs down.
    if (peak > 1) {
      const scale = 1 / peak
      for (let i = 0; i < DETECTION_WINDOW; i++) window[i] *= scale
    }

    const detector = this.detector
    detector.clarityThreshold = this.settings.clarityThreshold
    detector.minVolumeDecibels = this.settings.minVolumeDb
    const [frequency, clarity] = detector.findPitch(window, sampleRate)
    this.lastClarity = Number.isFinite(clarity) ? Math.min(1, Math.max(0, clarity)) : 0
    const inRange =
      Number.isFinite(frequency) &&
      frequency >= this.settings.minFrequency &&
      frequency <= this.settings.maxFrequency
    const voiced = inRange && clarity >= this.settings.clarityThreshold

    if (!voiced) {
      this.pendingMidi = null
      this.pendingCount = 0
      this.pitchHistoryCount = 0
      this.pitchHistoryWrite = 0
      if (this.analysisTargetMidi) {
        this.targetMidi = null
        this.targetRatio = 1
      }
      return
    }

    const tuning = this.settings.tuningHz
    let midi = frequencyToMidi(frequency, tuning)

    // A three-frame median suppresses isolated pitch-estimation spikes without
    // adding the lag of a long moving average.
    this.pitchHistory[this.pitchHistoryWrite] = midi
    this.pitchHistoryWrite = (this.pitchHistoryWrite + 1) % this.pitchHistory.length
    this.pitchHistoryCount = Math.min(this.pitchHistory.length, this.pitchHistoryCount + 1)
    if (this.pitchHistoryCount === this.pitchHistory.length) {
      const a = this.pitchHistory[0]
      const b = this.pitchHistory[1]
      const c = this.pitchHistory[2]
      midi = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
    }

    // Reject harmonics that do not belong to the configured vocal range.
    if (midi < 24 || midi > 108) return

    // Move the "stable" note only after a short confirmation, so single
    // unstable frames do not yank the pitch target around.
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
    if (this.smoothedMidi === null) {
      this.smoothedMidi = midi
    } else {
      this.smoothedMidi += (midi - this.smoothedMidi) * 0.4
    }
    this.lastVoicedFrame = this.frameCounter

    const noteMidi = this.smoothedMidi

    // Offline renders can provide a time-aligned note target track generated
    // by the pre-analysis pass. Pitchy still tracks the instantaneous F0, but
    // the analysed note boundaries decide which scale note is the target.
    if (this.analysisTargetMidi) {
      const frameIndex = Math.floor(
        (frameEndFrame - this.analysisFrameOffsetFrames) / this.analysisFrameHopFrames,
      )
      const analysedTarget = frameIndex >= 0 ? this.analysisTargetMidi[frameIndex] : Number.NaN
      if (!Number.isFinite(analysedTarget)) {
        this.targetMidi = null
        this.targetRatio = 1
        return
      }
      this.targetMidi = analysedTarget
      const correctionCents = calculateAdaptiveCorrectionCents({
        detectedMidi: noteMidi,
        targetMidi: analysedTarget,
        amount: this.settings.amount,
        humanize: this.settings.humanize,
        confidence: this.lastClarity,
      })
      this.targetRatio = centsToPitchRatio(correctionCents)
      return
    }

    const scale = this.settings.scalePitchClasses
    const candidate = nearestScaleNote(noteMidi, scale)
    if (this.targetMidi === null) {
      this.targetMidi = candidate
    } else if (candidate !== this.targetMidi) {
      // A key/scale change can make the current target illegal: follow immediately.
      const targetClass = ((this.targetMidi % 12) + 12) % 12
      const targetAllowed = scale.some((pitchClass) => ((pitchClass % 12) + 12) % 12 === targetClass)
      const currentDistance = Math.abs(noteMidi - this.targetMidi)
      const candidateDistance = Math.abs(noteMidi - candidate)
      // Otherwise only switch when the new target is clearly closer.
      if (!targetAllowed || candidateDistance + 0.06 < currentDistance) {
        this.targetMidi = candidate
      }
    }

    // Humanize is a deterministic soft-knee, not random detuning: correct the
    // note centre while leaving small natural pitch movement audible.
    const amount = Math.min(1, Math.max(0, this.settings.amount))
    const humanize = Math.min(1, Math.max(0, this.settings.humanize))
    const targetMidi = this.targetMidi ?? candidate
    const correctionCents = calculateAdaptiveCorrectionCents({
      detectedMidi: noteMidi,
      targetMidi,
      amount,
      humanize,
      confidence: this.lastClarity,
    })
    this.targetRatio = centsToPitchRatio(correctionCents)
  }

  private flushRecording() {
    if (this.recordFill > 0) {
      const chunk = this.recordBuffer.slice(0, this.recordFill)
      this.port.postMessage({ type: "record-chunk", pcm: chunk } satisfies AutoPitchWorkletOutMessage)
      this.recordBuffer = new Float32Array(RECORD_CHUNK_FRAMES)
      this.recordFill = 0
    }
    this.post({ type: "record-flushed" })
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const output = outputs[0]
    if (!output || output.length === 0) return true
    const outFrames = output[0].length
    for (let c = 0; c < output.length; c++) output[c].fill(0)

    const input = inputs[0]
    const inL = input && input.length > 0 ? input[0] : null
    if (!inL || outFrames > MAX_QUANTUM) {
      return true
    }
    const inR = input.length > 1 ? input[1] : inL
    const frames = Math.min(outFrames, inL.length)
    const channels = this.channels
    const shouldProcess = this.processing
    const adapter = this.adapter

    if (shouldProcess && adapter && !this.processedOnce) {
      adapter.reset()
    }

    // Smooth gain changes over the quantum to avoid zipper noise.
    const inputGainStep = (this.targetInputGain - this.inputGain) / frames
    const outputGainStep = (this.targetOutputGain - this.outputGain) / frames
    const mix = Math.min(1, Math.max(0, this.settings.dryWet))
    const latency = adapter ? Math.min(DRY_RING_FRAMES - 8, Math.max(0, adapter.latencyFrames)) : 0
    const interleaved = this.interleavedInput
    const ringSize = DRY_RING_FRAMES
    const dryRings = this.dryRings
    const dryScratch = this.dryScratch
    const dryScratchR = this.dryScratchR
    let inputPeak = 0

    for (let i = 0; i < frames; i++) {
      const gain = this.inputGain + inputGainStep * i
      const rawL = inL[i]
      const xL = rawL * gain
      const xR = channels === 2 ? (inR[i] ?? rawL) * gain : xL
      const magnitude = xL < 0 ? -xL : xL
      if (magnitude > inputPeak) inputPeak = magnitude

      // Dry ring buffer keeps the un-shifted signal aligned with Rubber Band's latency.
      const leftRing = dryRings[0]
      leftRing[this.dryWrite] = xL
      if (channels === 2) dryRings[1][this.dryWrite] = xR
      const readIndex = (this.dryWrite - latency + ringSize) % ringSize
      dryScratch[i] = leftRing[readIndex]
      if (channels === 2) {
        dryScratchR[i] = dryRings[1][readIndex]
        interleaved[i * 2] = xL
        interleaved[i * 2 + 1] = xR
      } else {
        interleaved[i] = xL
      }
      this.dryWrite = (this.dryWrite + 1) % ringSize

      // Detection runs on the mono, pre-correction signal.
      this.detectionRing[this.detectionWrite] = xL
      this.detectionWrite = (this.detectionWrite + 1) % DETECTION_WINDOW
      this.hopCounter += 1

      this.currentRatio += (this.targetRatio - this.currentRatio) * this.ratioAlpha
    }
    this.inputGain = this.targetInputGain
    this.outputGain = this.targetOutputGain

    if (this.hopCounter >= DETECTION_HOP) {
      this.hopCounter %= DETECTION_HOP
      this.runDetection(this.frameCounter + frames)
    }
    this.frameCounter += frames

    // Unvoiced -> glide the correction gently back to unity.
    const holdFrames = (UNVOICED_HOLD_MS / 1000) * sampleRate
    if (this.frameCounter - this.lastVoicedFrame > holdFrames) {
      if (this.stableMidi !== null) {
        this.stableMidi = null
        this.smoothedMidi = null
        this.targetMidi = null
      }
      this.targetRatio = 1
    }

    if (shouldProcess && adapter) {
      adapter.setFormantPreserved(this.settings.formantPreserved)
      this.appliedFormant = this.settings.formantPreserved
      adapter.setPitchRatio(this.currentRatio)
      adapter.process(interleaved, this.interleavedWet, frames)
      this.processedOnce = true
    } else {
      this.processedOnce = false
    }

    const wet = this.interleavedWet
    const useWet = shouldProcess && adapter !== null
    let outputPeak = 0
    const outL = output[0]
    const outR = output.length > 1 ? output[1] : null

    for (let i = 0; i < frames; i++) {
      const gain = this.outputGain + outputGainStep * i
      let yL: number
      let yR: number
      if (useWet) {
        const wetL = wet[i * channels]
        const wetR = channels === 2 ? wet[i * channels + 1] : wetL
        const dryL = dryScratch[i]
        const dryR = channels === 2 ? dryScratchR[i] : dryL
        yL = wetL * mix + dryL * (1 - mix)
        yR = wetR * mix + dryR * (1 - mix)
      } else if (this.insertMode) {
        // Bypassed or powered off insert: delayed dry keeps track alignment.
        yL = dryScratch[i]
        yR = channels === 2 ? dryScratchR[i] : dryScratch[i]
      } else {
        // Powered off / bypassed live input: zero-latency monitoring.
        const g = this.inputGain
        yL = inL[i] * g
        yR = channels === 2 ? (inR[i] ?? inL[i]) * g : yL
      }
      yL *= gain
      yR *= gain
      outL[i] = yL
      if (outR) outR[i] = channels === 2 ? yR : yL
      const magnitude = yL < 0 ? -yL : yL
      if (magnitude > outputPeak) outputPeak = magnitude

      if (this.recording) {
        this.recordBuffer[this.recordFill++] = yL
        if (this.recordFill >= RECORD_CHUNK_FRAMES) {
          const chunk = this.recordBuffer
          this.port.postMessage({ type: "record-chunk", pcm: chunk } satisfies AutoPitchWorkletOutMessage)
          this.recordBuffer = new Float32Array(RECORD_CHUNK_FRAMES)
          this.recordFill = 0
        }
      }
    }

    if (inputPeak > this.statusInputPeak) this.statusInputPeak = inputPeak
    if (outputPeak > this.statusOutputPeak) this.statusOutputPeak = outputPeak
    this.statusFrames += frames
    if (this.statusFrames >= STATUS_INTERVAL_FRAMES) {
      this.postStatus()
      this.statusFrames = 0
      this.statusInputPeak = 0
      this.statusOutputPeak = 0
    }

    return true
  }

  private postStatus() {
    const voiced =
      this.smoothedMidi !== null &&
      this.frameCounter - this.lastVoicedFrame <= (UNVOICED_HOLD_MS / 1000) * sampleRate
    const status: AutoPitchWorkletStatus = {
      voiced,
      confidence: this.lastClarity,
      detectedMidi: voiced ? this.smoothedMidi : null,
      targetMidi: voiced ? this.targetMidi : null,
      cents:
        voiced && this.smoothedMidi !== null && this.targetMidi !== null
          ? (this.smoothedMidi - this.targetMidi) * 100
          : null,
      shiftCents: Math.log2(this.currentRatio) * 1200,
      ratio: this.currentRatio,
      inputPeakDb: gainToPeakDb(this.statusInputPeak),
      outputPeakDb: gainToPeakDb(this.statusOutputPeak),
      latencyFrames: this.adapter
        ? this.settings.powered && !this.settings.bypass
          ? this.adapter.latencyFrames
          : this.insertMode
            ? this.adapter.latencyFrames
            : 0
        : 0,
      processing: this.processing,
    }
    this.post({ type: "status", status })
  }
}

registerProcessor(PROCESSOR_NAME, AutoPitchProcessor)
