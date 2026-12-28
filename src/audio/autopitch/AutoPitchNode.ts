/**
 * Web Audio wrapper around the AutoPitch AudioWorklet.
 *
 * Owns the processor handshake (worklet module + Rubber Band WASM bytes),
 * forwards live parameters, exposes real-time status callbacks and collects
 * recorded PCM chunks produced on the audio thread.
 */

import type {
  AutoPitchProcessorSettings,
  AutoPitchWorkletInMessage,
  AutoPitchWorkletOutMessage,
  AutoPitchWorkletStatus,
} from "./types"

export const AUTOPITCH_PROCESSOR_NAME = "souflee-auto-pitch"
export const AUTOPITCH_WORKLET_URL = "/wasm/auto-pitch.worklet.js"
export const AUTOPITCH_WASM_URL = "/wasm/rubberband.wasm"

const READY_TIMEOUT_MS = 10000
const RECORD_FLUSH_TIMEOUT_MS = 1500

const workletModulePromises = new WeakMap<BaseAudioContext, Promise<void>>()
let wasmBinaryPromise: Promise<ArrayBuffer> | null = null

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

export function loadAutoPitchWorklet(context: AudioContext): Promise<void> {
  let pending = workletModulePromises.get(context)
  if (!pending) {
    if (!context.audioWorklet) {
      return Promise.reject(new Error("AudioWorklet is not supported in this browser."))
    }
    pending = context.audioWorklet.addModule(AUTOPITCH_WORKLET_URL).catch((error: unknown) => {
      workletModulePromises.delete(context)
      throw new Error(`AutoPitch worklet failed to load (${describeError(error)})`)
    })
    workletModulePromises.set(context, pending)
  }
  return pending
}

export function loadRubberBandWasm(): Promise<ArrayBuffer> {
  if (!wasmBinaryPromise) {
    wasmBinaryPromise = fetch(AUTOPITCH_WASM_URL)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Rubber Band WASM failed to load (HTTP ${response.status})`)
        }
        const buffer = await response.arrayBuffer()
        if (buffer.byteLength < 1024) {
          throw new Error("Rubber Band WASM file was empty or invalid")
        }
        return buffer
      })
      .catch((error: unknown) => {
        wasmBinaryPromise = null
        throw new Error(describeError(error))
      })
  }
  return wasmBinaryPromise
}

export interface CreateAutoPitchNodeOptions {
  context: AudioContext
  channels: 1 | 2
  mode: "mic" | "insert"
  settings: AutoPitchProcessorSettings
}

export class AutoPitchNode {
  readonly input: GainNode
  readonly output: GainNode

  private readonly context: AudioContext
  private readonly worklet: AudioWorkletNode
  private readonly channelCount: 1 | 2
  private readonly mode: "mic" | "insert"

  private readyState = false
  private errorState: string | null = null
  private latencyFramesValue = 0
  private blockSizeValue = 0
  private latestStatus: AutoPitchWorkletStatus | null = null

  private statusListener: ((status: AutoPitchWorkletStatus) => void) | null = null
  private recordChunks: Float32Array[] = []
  private flushResolvers: Array<(pcm: Float32Array) => void> = []
  private disposed = false

  private constructor(
    context: AudioContext,
    worklet: AudioWorkletNode,
    channels: 1 | 2,
    mode: "mic" | "insert",
  ) {
    this.context = context
    this.worklet = worklet
    this.channelCount = channels
    this.mode = mode
    this.input = context.createGain()
    this.output = context.createGain()
    this.input.connect(worklet)
    worklet.connect(this.output)
    worklet.port.onmessage = (event: MessageEvent<AutoPitchWorkletOutMessage>) =>
      this.handleMessage(event.data)
  }

  /**
   * Loads the worklet bundle and Rubber Band WASM, then resolves once the
   * processor is ready. If the WASM cannot be initialised the node is still
   * returned in bypass mode with `error` set, so microphone monitoring and
   * dry recording keep working.
   */
  static async create(options: CreateAutoPitchNodeOptions): Promise<AutoPitchNode> {
    const { context, channels, mode, settings } = options
    await loadAutoPitchWorklet(context)

    const worklet = new AudioWorkletNode(context, AUTOPITCH_PROCESSOR_NAME, {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [channels],
      channelCount: channels,
      channelCountMode: "explicit",
      channelInterpretation: "speakers",
      processorOptions: { channels, mode },
    })
    const node = new AutoPitchNode(context, worklet, channels, mode)
    node.post({ type: "settings", settings })

    let wasmBinary: ArrayBuffer | null = null
    try {
      wasmBinary = await loadRubberBandWasm()
    } catch (error) {
      node.errorState = describeError(error)
      return node
    }

    const ready = new Promise<void>((resolve) => {
      node.readyResolvers.push(resolve)
    })
    node.post({ type: "init", wasmBinary })

    let timer = 0
    await Promise.race([
      ready,
      new Promise<void>((resolve) => {
        timer = window.setTimeout(() => {
          if (!node.readyState && !node.errorState) {
            node.errorState = "Rubber Band processor did not initialize in time"
          }
          resolve()
        }, READY_TIMEOUT_MS)
      }),
    ])
    window.clearTimeout(timer)
    return node
  }

  private readyResolvers: Array<() => void> = []

  get ready(): boolean {
    return this.readyState
  }

  get error(): string | null {
    return this.errorState
  }

  get latencyFrames(): number {
    return this.latencyFramesValue
  }

  get blockSize(): number {
    return this.blockSizeValue
  }

  get status(): AutoPitchWorkletStatus | null {
    return this.latestStatus
  }

  get channels(): 1 | 2 {
    return this.channelCount
  }

  get isInsert(): boolean {
    return this.mode === "insert"
  }

  setStatusListener(listener: ((status: AutoPitchWorkletStatus) => void) | null) {
    this.statusListener = listener
  }

  setSettings(settings: AutoPitchProcessorSettings) {
    if (this.disposed) return
    this.post({ type: "settings", settings })
  }

  reset() {
    if (this.disposed) return
    this.post({ type: "reset" })
  }

  startRecording() {
    if (this.disposed) return
    this.recordChunks = []
    this.post({ type: "record-start" })
  }

  stopRecording(): Promise<Float32Array> {
    if (this.disposed) return Promise.resolve(new Float32Array(0))
    const promise = new Promise<Float32Array>((resolve) => {
      this.flushResolvers.push(resolve)
    })
    this.post({ type: "record-stop" })
    return Promise.race([
      promise,
      new Promise<Float32Array>((resolve) => {
        window.setTimeout(() => resolve(this.takeRecordedChunks()), RECORD_FLUSH_TIMEOUT_MS)
      }),
    ])
  }

  private takeRecordedChunks(): Float32Array {
    const chunks = this.recordChunks
    this.recordChunks = []
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const pcm = new Float32Array(total)
    let offset = 0
    for (const chunk of chunks) {
      pcm.set(chunk, offset)
      offset += chunk.length
    }
    return pcm
  }

  private post(message: AutoPitchWorkletInMessage) {
    this.worklet.port.postMessage(message)
  }

  private handleMessage(message: AutoPitchWorkletOutMessage) {
    if (!message || typeof message !== "object") return
    switch (message.type) {
      case "ready":
        this.readyState = true
        this.latencyFramesValue = message.latencyFrames
        this.blockSizeValue = message.blockSize
        this.errorState = null
        this.readyResolvers.splice(0).forEach((resolve) => resolve())
        break
      case "error":
        this.errorState = message.message || "Rubber Band processor failed to initialize"
        this.readyResolvers.splice(0).forEach((resolve) => resolve())
        break
      case "status":
        this.latestStatus = message.status
        this.statusListener?.(message.status)
        break
      case "record-chunk":
        this.recordChunks.push(message.pcm)
        break
      case "record-flushed": {
        const pcm = this.takeRecordedChunks()
        this.flushResolvers.splice(0).forEach((resolve) => resolve(pcm))
        break
      }
      default:
        break
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.statusListener = null
    try {
      this.input.disconnect()
      this.output.disconnect()
      this.worklet.port.onmessage = null
      this.worklet.disconnect()
    } catch {
      // already disconnected
    }
    this.recordChunks = []
    this.flushResolvers = []
  }
}
