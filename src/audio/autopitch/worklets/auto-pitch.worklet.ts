/**
 * Bunnify AutoPitch AudioWorklet.
 *
 * Runs entirely on the audio thread: PitchCorrectionCore (YIN detector + scale snapping +
 * phase-vocoder pitch shifter with a latency-matched dry path). There is no WASM module to fetch
 * or initialize. If anything inside the DSP throws, the processor reports the error and passes the
 * dry input straight through so the track keeps sounding.
 */

import { PitchCorrectionCore } from "../pitchDsp"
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
const ZERO_BLOCK = new Float32Array(256)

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

class AutoPitchProcessor extends AudioWorkletProcessor {
  private readonly core: PitchCorrectionCore
  private failed: string | null = null

  constructor(options?: WorkletProcessorOptions) {
    super(options)
    const channels = options?.processorOptions?.channels === 2 ? 2 : 1
    this.core = new PitchCorrectionCore(sampleRate, channels, DEFAULT_SETTINGS)
    this.port.onmessage = (event: MessageEvent<AutoPitchWorkletInMessage>) => this.handleMessage(event.data)
    this.post({
      type: "ready",
      blockSize: 512,
      latencyFrames: this.core.latencyFrames,
      sampleRate,
    })
  }

  private post(message: AutoPitchWorkletOutMessage) {
    this.port.postMessage(message)
  }

  private handleMessage(message: AutoPitchWorkletInMessage) {
    if (!message || typeof message !== "object") return
    switch (message.type) {
      case "settings":
        this.core.setSettings(message.settings)
        break
      case "reset":
        this.core.reset()
        break
      default:
        break
    }
  }

  private bypass(inputs: Float32Array[][], outputs: Float32Array[][], frames: number) {
    const output = outputs[0]
    const input = inputs[0]
    for (let channel = 0; channel < output.length; channel++) {
      const out = output[channel]
      const source = input?.[channel] ?? input?.[0]
      if (source) out.set(source.subarray(0, frames))
      else out.fill(0, 0, frames)
    }
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const output = outputs[0]
    if (!output || output.length === 0) return true
    const frames = Math.min(output[0].length, ZERO_BLOCK.length)
    const input = inputs[0]

    if (this.failed) {
      this.bypass(inputs, outputs, frames)
      return true
    }

    try {
      const inL = input && input[0] ? input[0] : ZERO_BLOCK
      const inR = input && input[0] ? (input[1] ?? inL) : ZERO_BLOCK
      this.core.processBlock([inL, inR], output, frames)
      if (this.core.statusReady) {
        this.post({
          type: "status",
          status: this.core.takeStatus() as AutoPitchWorkletStatus,
        })
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.failed = message
      this.post({ type: "error", message })
      this.bypass(inputs, outputs, frames)
    }
    return true
  }
}

registerProcessor(PROCESSOR_NAME, AutoPitchProcessor)
