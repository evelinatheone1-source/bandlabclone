/**
 * Main-thread controller for the AutoPitch engine.
 *
 * - Owns the live microphone chain: mic -> AutoPitchNode -> monitor gain.
 * - Captures processed vocal takes on the audio thread (record chunks).
 * - Creates per-track insert nodes for playback of recorded vocal tracks.
 * - Exposes an immutable snapshot for React (useSyncExternalStore).
 * - Detects the project key from live input for "AutoDetect Key".
 */

import { AutoPitchNode } from "./AutoPitchNode"
import { createAirwindowsLiveInsert, type AirwindowsLiveInsert } from "@/src/audio/airwindows/AirwindowsLiveNode"
import type { AirwindowsInsert } from "@/src/audio/airwindows/AirwindowsRenderClient"
import { detectKeyFromHistogram, isAutoPitchScale, pitchClassesFor, VOCAL_RANGES } from "./scaleUtils"
import type {
  AutoPitchKeyResult,
  AutoPitchProcessorSettings,
  AutoPitchScaleName,
  AutoPitchSettings,
  AutoPitchSnapshot,
  AutoPitchWorkletStatus,
} from "./types"

export const INITIAL_AUTOPITCH_SNAPSHOT: AutoPitchSnapshot = {
  phase: "idle",
  error: null,
  micError: null,
  micActive: false,
  recording: false,
  processing: false,
  status: null,
  detectingKey: false,
  detectProgress: 0,
  devices: [],
  selectedDeviceId: null,
}

const FALLBACK_PROCESSOR_SETTINGS: AutoPitchProcessorSettings = {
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

/** Converts persisted track settings + project key into worklet parameters. */
export function buildProcessorSettings(
  settings: AutoPitchSettings,
  keyRoot: number,
  scale: string,
): AutoPitchProcessorSettings {
  const scaleName: AutoPitchScaleName = isAutoPitchScale(scale)
    ? scale
    : scale === "Minor"
      ? "Minor"
      : "Major"
  const range = VOCAL_RANGES[settings.vocalRange] ?? VOCAL_RANGES.mid
  return {
    powered: settings.enabled,
    bypass: settings.bypass,
    amount: Math.min(1, Math.max(0, settings.amount / 100)),
    speed: Math.min(1, Math.max(0, settings.speed / 100)),
    humanize: Math.min(1, Math.max(0, settings.humanize / 100)),
    formantPreserved: settings.formantPreserved,
    tuningHz: settings.tuningHz,
    inputGainDb: settings.inputGainDb,
    outputGainDb: settings.outputGainDb,
    dryWet: Math.min(1, Math.max(0, settings.dryWet / 100)),
    scalePitchClasses: pitchClassesFor(keyRoot, scaleName),
    minFrequency: range.min,
    maxFrequency: range.max,
    minVolumeDb: -45,
    clarityThreshold: 0.85,
  }
}

export interface AutoPitchInsert {
  input: AudioNode
  output: AudioNode
  latencyFrames: number
  setSettings: (settings: AutoPitchProcessorSettings) => void
  dispose: () => void
}

export interface RecordedTake {
  pcm: Float32Array
  sampleRate: number
}

type Listener = () => void

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

function describeMicError(error: unknown): string {
  const name = (error as { name?: string } | null)?.name
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Microphone access was denied. Allow microphone access in your browser settings to use AutoPitch."
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No microphone was found. Connect an audio input device and try again."
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The microphone is busy or unavailable. Close other apps using it and try again."
  }
  if (name === "OverconstrainedError") {
    return "The selected microphone is not available."
  }
  return describeError(error) || "Could not start the microphone."
}

interface KeyDetectionSession {
  histogram: number[]
  startedAt: number
  lastStatusAt: number
  durationMs: number
  timer: number
  resolve: (result: AutoPitchKeyResult | null) => void
}

export class AutoPitchEngine {
  private readonly getContext: () => AudioContext
  private readonly onError: (message: string) => void

  private snapshot: AutoPitchSnapshot = { ...INITIAL_AUTOPITCH_SNAPSHOT }
  private readonly listeners = new Set<Listener>()

  private processorSettings: AutoPitchProcessorSettings = FALLBACK_PROCESSOR_SETTINGS

  private micNode: AutoPitchNode | null = null
  private micSource: MediaStreamAudioSourceNode | null = null
  private monitorGain: GainNode | null = null
  private micAirwindows: AirwindowsLiveInsert | null = null
  private liveAirwindowsChain: AirwindowsInsert[] = []
  private micAirwindowsGeneration = 0
  private recordingAirwindows: AirwindowsLiveInsert | null = null
  private micAirwindowsNeedsRebuild = false
  private stream: MediaStream | null = null
  private micStarting: Promise<void> | null = null
  private micGeneration = 0

  private liveEnabled = false
  private monitorWanted = false
  private recording = false
  private recordTrimFrames = 0

  private selectedTrackId: string | null = null
  private readonly inserts = new Map<string, AutoPitchNode>()
  private readonly insertStatuses = new Map<string, AutoPitchWorkletStatus>()
  private lastMicStatus: AutoPitchWorkletStatus | null = null

  private deviceId: string | null = null
  private deviceListenerInstalled = false
  private recoveryInstalled = false
  private gestureAcquireBound = false
  private contextsWatched = new WeakSet<AudioContext>()
  private readonly onDeviceChange = () => {
    void this.refreshDevices()
    const live = this.stream?.getAudioTracks().some((track) => track.readyState === "live")
    if (!live && (this.liveEnabled || this.monitorWanted || this.recording)) {
      void this.ensureMic().catch(() => {})
    }
  }
  private readonly onVisibility = () => {
    if (typeof document === "undefined" || document.visibilityState !== "visible") return
    if (!(this.liveEnabled || this.monitorWanted || this.recording)) return
    try {
      const ctx = this.getContext()
      if (ctx.state === "suspended") void ctx.resume().catch(() => {})
    } catch {
      // context not ready yet
    }
  }
  private readonly onPointerDown = () => {
    if (!(this.liveEnabled || this.monitorWanted || this.recording)) return
    try {
      const ctx = this.getContext()
      if (ctx.state === "suspended") void ctx.resume().catch(() => {})
    } catch {
      // context not ready yet
    }
  }

  private keyDetection: KeyDetectionSession | null = null

  constructor(options: { getContext: () => AudioContext; onError?: (message: string) => void }) {
    this.getContext = options.getContext
    this.onError = options.onError ?? (() => {})
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = (): AutoPitchSnapshot => this.snapshot

  private update(patch: Partial<AutoPitchSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  private reportProcessorError(message: string) {
    if (this.snapshot.error === message && this.snapshot.phase === "error") return
    this.update({ phase: "error", error: message })
    this.onError(message)
  }

  private clearProcessorError() {
    if (this.snapshot.phase === "error" || this.snapshot.error) {
      this.update({ phase: "ready", error: null })
    }
  }

  // ---------------------------------------------------------------- settings

  /** Live-input settings for the selected vocal track (also updates inserts). */
  setLiveSettings(settings: AutoPitchProcessorSettings) {
    this.processorSettings = settings
    this.micNode?.setSettings(settings)
    const selected = this.selectedTrackId
    if (selected) {
      this.inserts.get(selected)?.setSettings(settings)
    }
  }

  updateTrackSettings(trackId: string, settings: AutoPitchProcessorSettings) {
    this.inserts.get(trackId)?.setSettings(settings)
    if (trackId === this.selectedTrackId) this.processorSettings = settings
  }

  setSelectedTrack(trackId: string | null) {
    if (this.selectedTrackId === trackId) return
    this.selectedTrackId = trackId
    if (!this.snapshot.micActive) {
      const status = trackId ? (this.insertStatuses.get(trackId) ?? null) : null
      this.update({ status, processing: status?.processing ?? false })
    }
  }

  // ---------------------------------------------------------------- mic chain

  /**
   * Arms the live input for the selected track. Pass `acquire = false` when
   * syncing state outside a user gesture (e.g. restoring a saved project).
   */
  setLiveEnabled(enabled: boolean, acquire = true) {
    this.liveEnabled = enabled
    if (enabled) {
      if (acquire) this.acquireMic()
      else this.bindGestureAcquire()
    } else {
      this.releaseIfIdle()
    }
  }

  /**
   * A restored project can have AutoPitch already powered on. Browsers (and
   * iOS Safari in particular) only allow microphone access after a gesture,
   * so arm the input on the next interaction anywhere in the page.
   */
  private bindGestureAcquire() {
    if (this.gestureAcquireBound || typeof window === "undefined") return
    this.gestureAcquireBound = true
    const handler = () => {
      this.gestureAcquireBound = false
      window.removeEventListener("pointerdown", handler, true)
      window.removeEventListener("keydown", handler, true)
      if (this.liveEnabled) this.acquireMic()
    }
    window.addEventListener("pointerdown", handler, true)
    window.addEventListener("keydown", handler, true)
  }

  /** Apply the selected track's Airwindows chain to live microphone monitoring. */
  setLiveAirwindowsChain(chain: readonly AirwindowsInsert[]) {
    this.micAirwindowsGeneration += 1
    this.liveAirwindowsChain = chain.map((effect) => ({
      ...effect,
      parameters: { ...effect.parameters },
    }))
    if (this.recording) {
      this.micAirwindowsNeedsRebuild = true
      return
    }
    if (this.micNode && this.monitorGain) void this.rebuildMicAirwindows()
  }

  setLiveAirwindowsEnabled(effectId: string, enabled: boolean) {
    this.micAirwindows?.setEffectEnabled(effectId, enabled)
  }

  setLiveAirwindowsParameter(effectId: string, name: string, value: number) {
    this.micAirwindows?.setEffectParameter(effectId, name, value)
  }

  private async rebuildMicAirwindows() {
    const micNode = this.micNode
    const monitor = this.monitorGain
    if (!micNode || !monitor) return
    const generation = this.micGeneration
    const chainGeneration = this.micAirwindowsGeneration
    const chain = this.liveAirwindowsChain
    let next: AirwindowsLiveInsert | null = null
    try {
      next = await createAirwindowsLiveInsert(this.getContext(), chain)
    } catch (error) {
      this.onError(error instanceof Error ? `Airwindows mic monitor: ${error.message}` : "Airwindows mic monitor could not start.")
      return
    }
    if (this.micNode !== micNode || this.monitorGain !== monitor || generation !== this.micGeneration || chainGeneration !== this.micAirwindowsGeneration) {
      next?.dispose()
      return
    }
    const previous = this.micAirwindows
    micNode.output.disconnect()
    previous?.output.disconnect()
    if (next?.unavailableEffects.length) {
      this.onError("Airwindows skipped effects missing from this WASM build: " + next.unavailableEffects.join(", "))
    }
    if (next) {
      micNode.output.connect(next.input)
      next.output.connect(monitor)
    } else {
      micNode.output.connect(monitor)
    }
    this.micAirwindows = next
    previous?.dispose()
  }

  setMonitoring(enabled: boolean) {
    this.monitorWanted = enabled
    if (this.monitorGain) {
      const ctx = this.getContext()
      this.monitorGain.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.015)
    }
    if (enabled) this.acquireMic()
    else this.releaseIfIdle()
  }

  /** Must be called synchronously from a user gesture on iOS Safari. */
  acquireMic() {
    void this.ensureMic().catch(() => {})
  }

  private releaseIfIdle() {
    if (this.liveEnabled || this.monitorWanted || this.recording) return
    this.teardownMic()
  }

  private async ensureMic(): Promise<void> {
    if (this.micNode) return
    if (this.micStarting) return this.micStarting
    const pending = this.startMicInternal().finally(() => {
      if (this.micStarting === pending) this.micStarting = null
    })
    this.micStarting = pending
    return pending
  }

  private async startMicInternal(): Promise<void> {
    this.installRecoveryListeners()
    const generation = this.micGeneration
    let stream: MediaStream | null = null
    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("This browser does not expose microphone input.")
      }
      const ctx = this.getContext()
      if (ctx.state === "suspended") void ctx.resume()
      this.watchContext(ctx)
      this.update({ phase: this.snapshot.phase === "error" ? "error" : "loading" })

      const baseAudio: MediaTrackConstraints = {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: { ideal: 1 },
      }
      const getStream = async (deviceId: string | null) => {
        const audio = deviceId ? { ...baseAudio, deviceId: { exact: deviceId } } : baseAudio
        return navigator.mediaDevices.getUserMedia({ audio, video: false })
      }

      try {
        stream = await getStream(this.deviceId)
      } catch (error) {
        const name = (error as { name?: string } | null)?.name
        if (this.deviceId && (name === "OverconstrainedError" || name === "NotFoundError")) {
          this.deviceId = null
          this.update({ selectedDeviceId: null })
          stream = await getStream(null)
        } else {
          throw error
        }
      }
      this.stream = stream

      const source = ctx.createMediaStreamSource(stream)
      this.micSource = source

      const node = await AutoPitchNode.create({
        context: ctx,
        channels: 1,
        mode: "mic",
        settings: this.processorSettings,
      })

      // The request was superseded (mic torn down or device switched) while loading.
      if (this.stream !== stream || generation !== this.micGeneration) {
        node.dispose()
        try {
          source.disconnect()
        } catch {
          // ignore
        }
        return
      }

      const micChainGeneration = this.micAirwindowsGeneration
      let micAirwindows: AirwindowsLiveInsert | null = null
      if (this.liveAirwindowsChain.some((effect) => effect.enabled)) {
        try {
          micAirwindows = await createAirwindowsLiveInsert(ctx, this.liveAirwindowsChain)
        } catch (error) {
          this.onError(error instanceof Error ? `Airwindows mic monitor: ${error.message}` : "Airwindows mic monitor could not start.")
        }
      }
      if (micAirwindows?.unavailableEffects.length) {
        this.onError("Airwindows skipped effects missing from this WASM build: " + micAirwindows.unavailableEffects.join(", "))
      }
      if (this.stream !== stream || generation !== this.micGeneration) {
        micAirwindows?.dispose()
        node.dispose()
        try { source.disconnect() } catch { /* ignore */ }
        return
      }

      this.micNode = node
      this.micAirwindows = micAirwindows
      const initialChainGeneration = micChainGeneration
      const monitor = ctx.createGain()
      monitor.gain.value = this.monitorWanted ? 1 : 0
      this.monitorGain = monitor
      source.connect(node.input)
      if (micAirwindows) {
        node.output.connect(micAirwindows.input)
        micAirwindows.output.connect(monitor)
      } else {
        node.output.connect(monitor)
      }
      monitor.connect(ctx.destination)
      node.setStatusListener((status) => this.handleMicStatus(status))
      if (initialChainGeneration !== this.micAirwindowsGeneration) void this.rebuildMicAirwindows()

      const track = stream.getAudioTracks()[0]
      if (track) {
        track.onended = () => {
          if (this.stream !== stream) return
          this.update({ micError: "Audio input disconnected. Reconnecting…" })
          this.teardownMic()
          if (this.liveEnabled || this.monitorWanted || this.recording) {
            void this.ensureMic().catch(() => {})
          }
        }
      }

      if (node.error) {
        this.update({ micActive: true, micError: null })
        this.reportProcessorError(node.error)
      } else {
        this.update({
          micActive: true,
          micError: null,
          phase: "ready",
          error: null,
          processing: node.status?.processing ?? false,
        })
      }
      await this.refreshDevices()
    } catch (error) {
      if (stream) {
        stream.getTracks().forEach((track) => {
          track.onended = null
          track.stop()
        })
      }
      if (this.stream === stream) this.stream = null
      const message = describeMicError(error)
      this.update({ micError: message, micActive: false })
      this.onError(message)
      throw error
    }
  }

  private teardownMic() {
    this.micGeneration += 1
    this.lastMicStatus = null
    this.micAirwindows?.dispose()
    this.micAirwindows = null
    this.recordingAirwindows = null
    this.micAirwindowsNeedsRebuild = false
    if (this.micNode) {
      this.micNode.setStatusListener(null)
      this.micNode.dispose()
      this.micNode = null
    }
    if (this.micSource) {
      try {
        this.micSource.disconnect()
      } catch {
        // ignore
      }
      this.micSource = null
    }
    if (this.monitorGain) {
      try {
        this.monitorGain.disconnect()
      } catch {
        // ignore
      }
      this.monitorGain = null
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        track.onended = null
        track.stop()
      })
      this.stream = null
    }
    if (this.keyDetection) this.finishKeyDetection(null)
    this.update({ micActive: false, recording: false, processing: false })
  }

  private handleMicStatus(status: AutoPitchWorkletStatus) {
    this.lastMicStatus = status
    this.accumulateKeyDetection(status)
    if (!this.snapshot.micActive) return
    this.update({
      status,
      processing: status.processing && this.snapshot.phase === "ready",
    })
  }

  // ------------------------------------------------------------- input device

  async refreshDevices(): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      const inputs = all
        .filter((device) => device.kind === "audioinput")
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Microphone ${index + 1}`,
        }))
      this.update({ devices: inputs })
      if (!this.deviceListenerInstalled) {
        this.deviceListenerInstalled = true
        navigator.mediaDevices.addEventListener?.("devicechange", this.onDeviceChange)
      }
    } catch {
      // enumeration can fail without permission; ignore until granted
    }
  }

  async setDevice(deviceId: string | null) {
    if (deviceId === this.deviceId) return
    this.deviceId = deviceId
    this.update({ selectedDeviceId: deviceId })
    if (!this.stream && !this.micNode) return
    const shouldRestart = this.liveEnabled || this.monitorWanted || this.recording
    this.teardownMic()
    if (shouldRestart) {
      try {
        await this.ensureMic()
      } catch {
        // error already surfaced through the snapshot
      }
    }
  }

  // ---------------------------------------------------------------- recording

  async startRecording(): Promise<void> {
    this.recording = true
    try {
      await this.ensureMic()
    } catch (error) {
      this.recording = false
      throw error
    }
    // Recording was cancelled while the microphone was still starting.
    if (!this.recording) return
    const node = this.micNode
    if (!node) {
      this.recording = false
      throw new Error(this.snapshot.micError ?? "Microphone is not available.")
    }
    this.recordTrimFrames = this.snapshot.processing ? node.latencyFrames : 0
    this.recordingAirwindows = this.micAirwindows
    if (this.recordingAirwindows) this.recordingAirwindows.startRecording()
    else node.startRecording()
    this.update({ recording: true })
  }

  async stopRecording(): Promise<RecordedTake | null> {
    const node = this.micNode
    const airwindowsRecorder = this.recordingAirwindows
    if (!this.recording) return null
    const pcm = airwindowsRecorder
      ? await airwindowsRecorder.stopRecording()
      : node
        ? await node.stopRecording()
        : new Float32Array(0)
    // AutoPitch's microphone recorder stores mono PCM, so the trim is in samples,
    // not stereo frames. Airwindows capture is also mono and follows that same clock.
    const trim = Math.min(this.recordTrimFrames, pcm.length)
    const trimmed = trim > 0 ? pcm.slice(trim) : pcm
    this.recording = false
    this.recordingAirwindows = null
    this.recordTrimFrames = 0
    this.update({ recording: false })
    const shouldRebuild = this.micAirwindowsNeedsRebuild
    this.micAirwindowsNeedsRebuild = false
    if (shouldRebuild && (this.liveEnabled || this.monitorWanted)) {
      await this.rebuildMicAirwindows()
    }
    const sampleRate = this.getContext().sampleRate
    this.releaseIfIdle()
    return { pcm: trimmed, sampleRate }
  }

  // ------------------------------------------------------------------ inserts

  async createInsert(trackId: string, settings: AutoPitchProcessorSettings): Promise<AutoPitchInsert | null> {
    let ctx: AudioContext
    try {
      ctx = this.getContext()
    } catch {
      return null
    }
    let node: AutoPitchNode
    try {
      node = await AutoPitchNode.create({ context: ctx, channels: 2, mode: "insert", settings })
    } catch (error) {
      this.reportProcessorError(describeError(error))
      return null
    }
    if (!node.ready) {
      const message = node.error ?? "Rubber Band processor is unavailable."
      node.dispose()
      this.reportProcessorError(message)
      return null
    }
    this.clearProcessorError()
    this.inserts.set(trackId, node)
    node.setStatusListener((status) => {
      this.insertStatuses.set(trackId, status)
      if (trackId === this.selectedTrackId && !this.snapshot.micActive) {
        this.update({ status, processing: status.processing })
      }
    })
    return {
      input: node.input,
      output: node.output,
      latencyFrames: node.latencyFrames,
      setSettings: (next) => node.setSettings(next),
      dispose: () => {
        node.setStatusListener(null)
        node.dispose()
        if (this.inserts.get(trackId) === node) {
          this.inserts.delete(trackId)
          this.insertStatuses.delete(trackId)
        }
        if (trackId === this.selectedTrackId && !this.snapshot.micActive) {
          this.update({ status: null, processing: false })
        }
      },
    }
  }

  // -------------------------------------------------------------- key detect

  async detectKey(durationMs = 2600): Promise<AutoPitchKeyResult | null> {
    if (this.keyDetection) return null
    try {
      await this.ensureMic()
    } catch {
      return null
    }
    if (!this.micNode) return null
    return new Promise<AutoPitchKeyResult | null>((resolve) => {
      const timer = window.setTimeout(() => {
        const result = detectKeyFromHistogram(this.keyDetection?.histogram ?? [])
        this.finishKeyDetection(result)
      }, durationMs)
      this.keyDetection = {
        histogram: new Array<number>(12).fill(0),
        startedAt: performance.now(),
        lastStatusAt: performance.now(),
        durationMs,
        timer,
        resolve,
      }
      this.update({ detectingKey: true, detectProgress: 0 })
    })
  }

  private accumulateKeyDetection(status: AutoPitchWorkletStatus) {
    const session = this.keyDetection
    if (!session) return
    const now = performance.now()
    const delta = Math.min(250, Math.max(0, now - session.lastStatusAt))
    session.lastStatusAt = now
    if (status.voiced && status.detectedMidi !== null) {
      const pitchClass = ((Math.round(status.detectedMidi) % 12) + 12) % 12
      session.histogram[pitchClass] += delta
    }
    const progress = Math.min(1, (now - session.startedAt) / session.durationMs)
    this.update({ detectProgress: progress })
  }

  private finishKeyDetection(result: AutoPitchKeyResult | null) {
    const session = this.keyDetection
    if (!session) return
    window.clearTimeout(session.timer)
    this.keyDetection = null
    this.update({ detectingKey: false, detectProgress: 0 })
    session.resolve(result)
    this.releaseIfIdle()
  }

  // ---------------------------------------------------------------- recovery

  private installRecoveryListeners() {
    if (this.recoveryInstalled) return
    this.recoveryInstalled = true
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibility)
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pointerdown", this.onPointerDown, { passive: true })
    }
  }

  private watchContext(ctx: AudioContext) {
    if (this.contextsWatched.has(ctx)) return
    this.contextsWatched.add(ctx)
    ctx.addEventListener("statechange", () => {
      if (ctx.state === "running" && (this.liveEnabled || this.monitorWanted || this.recording)) {
        if (!this.stream || !this.stream.getAudioTracks().some((track) => track.readyState === "live")) {
          void this.ensureMic().catch(() => {})
        }
      }
    })
  }

  dispose() {
    if (this.keyDetection) this.finishKeyDetection(null)
    this.liveEnabled = false
    this.monitorWanted = false
    this.recording = false
    this.teardownMic()
    this.inserts.forEach((node) => {
      node.setStatusListener(null)
      node.dispose()
    })
    this.inserts.clear()
    this.insertStatuses.clear()
    if (this.deviceListenerInstalled && typeof navigator !== "undefined") {
      navigator.mediaDevices?.removeEventListener?.("devicechange", this.onDeviceChange)
      this.deviceListenerInstalled = false
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.onVisibility)
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerdown", this.onPointerDown)
    }
    this.listeners.clear()
  }
}
