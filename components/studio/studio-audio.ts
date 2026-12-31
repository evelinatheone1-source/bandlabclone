import type { StudioDoc, Track } from "./studio-state"
import type { FxPreset } from "./mobile/fx-presets"
import { loadAutoPitchWorklet } from "@/src/audio/autopitch/AutoPitchNode"
import { buildProcessorSettings } from "@/src/audio/autopitch/AutoPitchEngine"
import { renderPitchCorrectedBuffer } from "@/src/audio/autopitch/offlinePitch"
import { loadGateWorklet } from "./track-fx"
import { metronomeSampleUrl, type MetronomeSoundId } from "@/lib/bandlab-official"

/** A real-time insert effect created for a single track's playback. */
export interface TrackInsertHandle {
  input: AudioNode
  output: AudioNode
  latencyFrames: number
  dispose: () => void
}

export type TrackInsertFactory = (context: AudioContext, track: Track) => Promise<TrackInsertHandle | null>
/** Builds the live effect chain for a track's FX preset. */
export type TrackFxFactory = (context: AudioContext, preset: FxPreset) => Promise<TrackInsertHandle | null>

interface PlaybackPlan {
  track: Track
  asset: AudioAsset
  region: StudioDoc["tracks"][number]["regions"][number]
  /** Buffer seconds to start reading from, already scaled by the clip's playback speed. */
  offset: number
  /** Length to play in timeline seconds. */
  duration: number
  regionStartSec: number
  /** Timeline seconds into the region where playback begins (drives partial fades). */
  elapsedSec: number
}

const MIN_STRETCH = 0.5
const MAX_STRETCH = 2

function clampStretch(value: number | undefined): number {
  if (!Number.isFinite(value) || !value) return 1
  return Math.min(MAX_STRETCH, Math.max(MIN_STRETCH, value))
}

function reverseBuffer(ctx: BaseAudioContext, buffer: AudioBuffer): AudioBuffer {
  const output = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const input = buffer.getChannelData(channel)
    const target = output.getChannelData(channel)
    for (let i = 0; i < input.length; i++) target[i] = input[input.length - 1 - i]
  }
  return output
}

/** Downward expander: learns the clip's noise floor from its quietest frames and ducks everything below it. */
function denoiseBuffer(ctx: BaseAudioContext, buffer: AudioBuffer): AudioBuffer {
  const output = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
  const frame = 1024
  const reference = buffer.getChannelData(0)
  const levels: number[] = []
  for (let start = 0; start + frame <= reference.length; start += frame) {
    let sum = 0
    for (let i = start; i < start + frame; i++) sum += reference[i] * reference[i]
    levels.push(Math.sqrt(sum / frame))
  }
  levels.sort((a, b) => a - b)
  const noiseFloor = levels[Math.floor(levels.length * 0.1)] ?? 0
  const threshold = Math.max(noiseFloor * 2.4, 0.004)
  const decay = Math.pow(0.9993, buffer.sampleRate / 44100)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const input = buffer.getChannelData(channel)
    const target = output.getChannelData(channel)
    let envelope = 0
    let gate = 1
    for (let i = 0; i < input.length; i++) {
      const sample = input[i]
      const magnitude = Math.abs(sample)
      envelope = magnitude > envelope ? magnitude : envelope * decay
      const nextGate = envelope < threshold ? 0.14 : 1
      gate += (nextGate - gate) * 0.0035
      target[i] = sample * gate
    }
  }
  return output
}

export interface AudioAsset {
  buffer: AudioBuffer
  /** normalised peak amplitude buckets used to draw the region waveform */
  peaks: Float32Array
  duration: number
}

const PEAK_BUCKETS = 2400

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
}

/**
 * decodeAudioData that also works on older iOS Safari builds whose promise form is missing.
 * Each attempt gets its own ArrayBuffer copy because a failed decode can detach the input.
 */
export async function decodeAudioBuffer(context: BaseAudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  try {
    return await context.decodeAudioData(data.slice(0))
  } catch (firstError) {
    const copy = data.slice(0)
    try {
      return await new Promise<AudioBuffer>((resolve, reject) => {
        const maybe = context.decodeAudioData(copy, resolve, reject)
        if (maybe && typeof (maybe as Promise<AudioBuffer>).then === "function") {
          ;(maybe as Promise<AudioBuffer>).then(resolve, reject)
        }
      })
    } catch {
      throw firstError
    }
  }
}

export function computePeaks(buffer: AudioBuffer): Float32Array {
  const peaks = new Float32Array(PEAK_BUCKETS)
  const channels = Math.min(buffer.numberOfChannels, 2)
  const length = buffer.length
  let max = 0
  for (let bucket = 0; bucket < PEAK_BUCKETS; bucket++) {
    const from = Math.floor((bucket / PEAK_BUCKETS) * length)
    const to = Math.max(from + 1, Math.floor(((bucket + 1) / PEAK_BUCKETS) * length))
    let peak = 0
    for (let channel = 0; channel < channels; channel++) {
      const data = buffer.getChannelData(channel)
      const step = Math.max(1, Math.floor((to - from) / 64))
      for (let i = from; i < to; i += step) {
        const value = Math.abs(data[i])
        if (value > peak) peak = value
      }
    }
    peaks[bucket] = peak
    if (peak > max) max = peak
  }
  if (max > 0) {
    for (let i = 0; i < PEAK_BUCKETS; i++) peaks[i] = Math.min(1, peaks[i] / max)
  }
  return peaks
}

export class StudioAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private sources: AudioBufferSourceNode[] = []
  private trackGains = new Map<string, GainNode>()
  private trackPanners = new Map<string, StereoPannerNode>()
  private activeInserts: TrackInsertHandle[] = []
  private extraNodes: AudioNode[] = []
  private insertFactory: TrackInsertFactory | null = null
  private fxFactory: TrackFxFactory | null = null
  private playToken = 0
  private metronomeBuffers = new Map<string, AudioBuffer>()
  private metronomePending = new Map<string, Promise<void>>()

  get context(): AudioContext | null {
    return this.ctx
  }

  setInsertFactory(factory: TrackInsertFactory | null) {
    this.insertFactory = factory
  }

  setFxFactory(factory: TrackFxFactory | null) {
    this.fxFactory = factory
  }

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      // "interactive" asks for the smallest output buffer the device offers, keeping mic monitoring and transport responsive.
      try {
        this.ctx = new Ctor({ latencyHint: "interactive" })
      } catch {
        this.ctx = new Ctor()
      }
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume()
    return this.ctx
  }

  /**
   * Loads what the first play press needs: the AutoPitch worklet, the noise-gate worklet and each
   * FX chain used in the project. Failures are swallowed here — playback retries lazily and reports then.
   */
  async warmUp(doc: StudioDoc): Promise<void> {
    const ctx = this.ensureContext()
    await Promise.allSettled([
      loadAutoPitchWorklet(ctx),
      loadGateWorklet(ctx),
    ])

    const factor = this.fxFactory
    if (!factor) return
    const seen = new Set<string>()
    for (const track of doc.tracks) {
      const preset = track.fxPresetId ? doc.fx?.presets.find((item) => item.id === track.fxPresetId) : undefined
      if (!preset || preset.blend <= 0 || !preset.chain.some((item) => item.enabled) || seen.has(preset.id)) continue
      seen.add(preset.id)
      const handle = await factor(ctx, preset).catch(() => null)
      handle?.dispose()
    }
  }

  async decodeFile(bufferId: string, file: File): Promise<AudioAsset> {
    const ctx = this.ensureContext()
    const data = await file.arrayBuffer()
    const buffer = await decodeAudioBuffer(ctx, data)
    if (!buffer.length || !Number.isFinite(buffer.duration) || buffer.duration <= 0) {
      throw new Error("The audio file is empty.")
    }
    const asset: AudioAsset = { buffer, peaks: computePeaks(buffer), duration: buffer.duration }
    this.assets.set(bufferId, asset)
    return asset
  }

  async decodeUrl(bufferId: string, url: string): Promise<AudioAsset> {
    const response = await fetch(url, { credentials: "same-origin" })
    if (!response.ok) throw new Error(`Could not load saved audio (${response.status}).`)
    const ctx = this.ensureContext()
    const buffer = await decodeAudioBuffer(ctx, await response.arrayBuffer())
    if (!buffer.length || !Number.isFinite(buffer.duration) || buffer.duration <= 0) {
      throw new Error("The saved audio file is empty.")
    }
    const asset: AudioAsset = { buffer, peaks: computePeaks(buffer), duration: buffer.duration }
    this.assets.set(bufferId, asset)
    return asset
  }

  assets = new Map<string, AudioAsset>()
  private variants = new Map<string, AudioBuffer>()

  setMasterDb(db: number) {
    if (!this.master || !this.ctx) return
    this.master.gain.setTargetAtTime(dbToGain(db), this.ctx.currentTime, 0.015)
  }

  /** Keeps the gain / pan of already scheduled tracks in sync while dragging faders. */
  setTrackMix(trackId: string, db: number, pan: number, audible = true) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const gain = this.trackGains.get(trackId)
    const panner = this.trackPanners.get(trackId)
    if (gain) gain.gain.setTargetAtTime(audible ? dbToGain(db) : 0, now, 0.015)
    if (panner) panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan / 100)), now, 0.015)
  }

  startPlayback(doc: StudioDoc, startBeat: number) {
    this.stop()
    const ctx = this.ensureContext()
    const master = this.master
    if (!master) return
    this.setMasterDb(doc.masterVolumeDb)
    const token = this.playToken

    const beatsPerSecond = doc.bpm / 60
    const startSec = startBeat / beatsPerSecond
    const anySolo = doc.tracks.some((track) => track.solo)
    const audibleTracks = doc.tracks.filter((track) => !track.muted && (!anySolo || track.solo))

    const plans: PlaybackPlan[] = []
    for (const track of audibleTracks) {
      for (const region of track.regions) {
        const asset = region.bufferId ? this.assets.get(region.bufferId) : undefined
        if (!asset) continue
        const regionStartSec = region.start / beatsPerSecond
        const regionEndSec = (region.start + region.length) / beatsPerSecond
        if (regionEndSec <= startSec + 0.01) continue
        const elapsedSec = Math.max(0, startSec - regionStartSec)
        const duration = regionEndSec - Math.max(startSec, regionStartSec)
        if (duration <= 0.01) continue
        const rate = clampStretch(region.stretch)
        let offset = elapsedSec * rate
        if (region.loop) {
          offset = asset.duration > 0 ? offset % asset.duration : 0
        } else if (offset >= asset.duration - 0.01) {
          continue
        }
        plans.push({ track, asset, region, offset, duration, regionStartSec, elapsedSec })
      }
    }
    if (plans.length === 0) return

    const factory = this.insertFactory
    const fxFactory = this.fxFactory
    const presetFor = (track: Track): FxPreset | undefined => {
      const presetId = track.fxPresetId
      if (!presetId) return undefined
      return doc.fx?.presets.find((preset) => preset.id === presetId)
    }
    const insertTracks = audibleTracks.filter((track) => {
      const hasAudio = track.regions.some((region) => region.bufferId && this.assets.has(region.bufferId))
      if (!hasAudio) return false
      const wantsAutoPitch = Boolean(factory && track.autopitch?.enabled)
      const preset = fxFactory ? presetFor(track) : undefined
      const wantsFx = Boolean(
        preset && preset.blend > 0 && preset.chain.some((item) => item.enabled),
      )
      return wantsAutoPitch || wantsFx
    })
    if ((!factory && !fxFactory) || insertTracks.length === 0) {
      this.schedulePlayback(plans, 0, startSec, beatsPerSecond)
      return
    }

    // AutoPitch inserts load their worklet lazily; schedule once the track chains exist.
    void (async () => {
      const created = new Map<string, TrackInsertHandle>()
      await Promise.all(
        insertTracks.map(async (track) => {
          const preset = fxFactory ? presetFor(track) : undefined
          const [autoHandle, fxHandle] = await Promise.all([
            factory && track.autopitch?.enabled
              ? factory(ctx, track).catch((error) => {
                  console.log("[v0] AutoPitch insert could not be created:", error)
                  return null
                })
              : Promise.resolve(null),
            fxFactory && preset
              ? fxFactory(ctx, preset).catch((error) => {
                  console.log("[v0] Track FX chain could not be created:", error)
                  return null
                })
              : Promise.resolve(null),
          ])
          if (!autoHandle && !fxHandle) return
          if (autoHandle && fxHandle) {
            try {
              autoHandle.output.connect(fxHandle.input)
            } catch (error) {
              console.log("[v0] Could not chain AutoPitch into track FX:", error)
              fxHandle.dispose()
              created.set(track.id, autoHandle)
              return
            }
            created.set(track.id, {
              input: autoHandle.input,
              output: fxHandle.output,
              latencyFrames: autoHandle.latencyFrames,
              dispose: () => {
                try {
                  autoHandle.dispose()
                } finally {
                  fxHandle.dispose()
                }
              },
            })
            return
          }
          const single = autoHandle ?? fxHandle
          if (!single) return
          created.set(track.id, {
            input: single.input,
            output: single.output,
            latencyFrames: autoHandle?.latencyFrames ?? 0,
            dispose: single.dispose,
          })
        }),
      )
      if (token !== this.playToken) {
        created.forEach((handle) => handle.dispose())
        return
      }
      if (created.size === 0) {
        this.schedulePlayback(plans, 0, startSec, beatsPerSecond)
        return
      }
      const latencyFrames = Math.max(
        0,
        ...Array.from(created.values()).map((handle) => handle.latencyFrames),
      )
      this.activeInserts = Array.from(created.values())
      this.schedulePlayback(plans, latencyFrames, startSec, beatsPerSecond, created)
    })()
  }

  private schedulePlayback(
    plans: PlaybackPlan[],
    latencyFrames: number,
    startSec: number,
    beatsPerSecond: number,
    inserts: Map<string, TrackInsertHandle> = new Map(),
  ) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const now = ctx.currentTime + 0.04
    const latencySec = latencyFrames / ctx.sampleRate

    const trackOutputs = new Map<string, GainNode>()
    const ensureOutput = (track: Track): GainNode => {
      const existing = trackOutputs.get(track.id)
      if (existing) return existing
      const gain = ctx.createGain()
      gain.gain.value = dbToGain(track.volumeDb)
      const panner = ctx.createStereoPanner()
      panner.pan.value = Math.max(-1, Math.min(1, track.pan / 100))
      gain.connect(panner)

      const insert = inserts.get(track.id)
      if (insert) {
        insert.output.connect(gain)
        // The insert output must still reach the master bus; previously this branch stopped at the
        // panner, so enabling AutoPitch left the track connected to nothing and muted it.
        panner.connect(master)
      } else if (latencySec > 0.0001) {
        // Keep unprocessed tracks aligned with the AutoPitch insert's latency.
        const delay = ctx.createDelay(Math.max(1, latencySec + 0.05))
        delay.delayTime.value = latencySec
        panner.connect(delay)
        delay.connect(master)
        this.extraNodes.push(delay)
      } else {
        panner.connect(master)
      }

      this.trackGains.set(track.id, gain)
      this.trackPanners.set(track.id, panner)
      trackOutputs.set(track.id, gain)
      return gain
    }

    for (const plan of plans) {
      const { track, asset, region, offset, duration, regionStartSec, elapsedSec } = plan
      const output = ensureOutput(track)
      const insert = inserts.get(track.id)
      const source = ctx.createBufferSource()
      source.buffer = this.getRegionBuffer(region, asset)
      source.playbackRate.value = clampStretch(region.stretch)
      if (region.transposeSemitones) source.detune.value = region.transposeSemitones * 100
      if (region.loop && source.buffer.duration > 0) {
        source.loop = true
        source.loopStart = 0
        source.loopEnd = source.buffer.duration
      }

      const when = now + Math.max(0, regionStartSec - startSec)
      const baseGain = dbToGain(region.gainDb ?? 0)
      const clipGain = ctx.createGain()
      const fadeIn = Math.max(0, (region.fadeInMs ?? 0) / 1000)
      const fadeOut = Math.max(0, (region.fadeOutMs ?? 0) / 1000)
      if (fadeIn > 0) {
        const startLevel = elapsedSec < fadeIn ? Math.max(0.0001, baseGain * (elapsedSec / fadeIn)) : baseGain
        clipGain.gain.setValueAtTime(startLevel, when)
        const remaining = fadeIn - elapsedSec
        if (remaining > 0) clipGain.gain.linearRampToValueAtTime(baseGain, when + Math.min(remaining, duration))
      } else {
        clipGain.gain.setValueAtTime(baseGain, when)
      }
      if (fadeOut > 0) {
        const fadeOutLength = Math.min(fadeOut, duration)
        clipGain.gain.setValueAtTime(baseGain, when + Math.max(0, duration - fadeOutLength))
        clipGain.gain.linearRampToValueAtTime(0.0001, when + duration)
      }

      source.connect(clipGain)
      if (insert) clipGain.connect(insert.input)
      else clipGain.connect(output)
      source.start(when, offset)
      source.stop(when + duration + 0.03)
      this.extraNodes.push(clipGain)
      this.sources.push(source)
    }
  }

  /** Reversed and denoised buffers are derived lazily from the decoded clip and cached per asset. */
  private getRegionBuffer(region: StudioDoc["tracks"][number]["regions"][number], asset: AudioAsset): AudioBuffer {
    if (!region.reversed && !region.denoise) return asset.buffer
    const ctx = this.ctx
    if (!ctx) return asset.buffer
    const baseKey = region.bufferId ?? "asset"
    let buffer = asset.buffer
    if (region.denoise) {
      const key = `${baseKey}:dn`
      let denoised = this.variants.get(key)
      if (!denoised) {
        denoised = denoiseBuffer(ctx, buffer)
        this.variants.set(key, denoised)
      }
      buffer = denoised
    }
    if (region.reversed) {
      const key = `${baseKey}:rev${region.denoise ? "+dn" : ""}`
      let reversed = this.variants.get(key)
      if (!reversed) {
        reversed = reverseBuffer(ctx, buffer)
        this.variants.set(key, reversed)
      }
      buffer = reversed
    }
    return buffer
  }

  stop() {
    this.playToken += 1
    for (const source of this.sources) {
      try {
        source.stop()
      } catch {
        // already stopped
      }
      source.disconnect()
    }
    this.sources = []
    this.trackGains.forEach((gain) => gain.disconnect())
    this.trackPanners.forEach((panner) => panner.disconnect())
    this.trackGains.clear()
    this.trackPanners.clear()
    for (const node of this.extraNodes) node.disconnect()
    this.extraNodes = []
    const inserts = this.activeInserts
    this.activeInserts = []
    inserts.forEach((insert) => {
      try {
        insert.dispose()
      } catch {
        // already disposed
      }
    })
  }

  /** Decodes and caches the official BandLab Mix Editor click clips for a metronome sound. */
  prepareMetronome(sound: MetronomeSoundId): Promise<void> {
    const ctx = this.ensureContext()
    const tasks = [true, false].map((accented) => {
      const url = metronomeSampleUrl(sound, accented)
      if (this.metronomeBuffers.has(url)) return Promise.resolve()
      const pending = this.metronomePending.get(url)
      if (pending) return pending
      const task = (async () => {
        try {
          const response = await fetch(url)
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
          this.metronomeBuffers.set(url, buffer)
        } catch (error) {
          console.log("[v0] Could not load metronome sound:", url, error)
        } finally {
          this.metronomePending.delete(url)
        }
      })()
      this.metronomePending.set(url, task)
      return task
    })
    return Promise.all(tasks).then(() => undefined)
  }

  click(accent: boolean, sound: MetronomeSoundId = "sineburst") {
    const ctx = this.ensureContext()
    const now = ctx.currentTime
    const sample = this.metronomeBuffers.get(metronomeSampleUrl(sound, accent))
    if (sample) {
      const source = ctx.createBufferSource()
      source.buffer = sample
      source.connect(ctx.destination)
      source.start(now)
      return
    }
    // Synth fallback while the official click clips are still decoding.
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(accent ? 1760 : 1175, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(accent ? 0.32 : 0.2, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  dispose() {
    this.stop()
    void this.ctx?.close()
    this.ctx = null
    this.master = null
    this.assets.clear()
    this.variants.clear()
    this.metronomeBuffers.clear()
    this.metronomePending.clear()
  }
}

export function sanitizeFileName(name: string): string {
  return name.replace(/\.[^.]+$/, "") || name
}

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = 2
  const sampleRate = buffer.sampleRate
  const frames = buffer.length
  const bytesPerSample = 2
  const blockAlign = channels * bytesPerSample
  const dataSize = frames * blockAlign
  const output = new ArrayBuffer(44 + dataSize)
  const view = new DataView(output)

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }

  writeString(0, "RIFF")
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, "WAVE")
  writeString(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeString(36, "data")
  view.setUint32(40, dataSize, true)

  const left = buffer.getChannelData(0)
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left
  let offset = 44
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]))
    const r = Math.max(-1, Math.min(1, right[i]))
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true)
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true)
    offset += 4
  }

  return new Blob([output], { type: "audio/wav" })
}

export interface RenderMixdownOptions {
  onEffectError?: (message: string) => void
}

/**
 * Renders the audible timeline to a stereo 16-bit WAV. AutoPitch-enabled tracks are corrected
 * offline through the same YIN + phase-vocoder core as the live AudioWorklet; if a correction
 * throws, that track is rendered dry and the failure is reported instead of muting the mix.
 */
export async function renderMixdown(
  doc: StudioDoc,
  assets: Map<string, AudioAsset>,
  options: RenderMixdownOptions = {},
): Promise<{ blob: Blob; duration: number } | null> {
  const beatsPerSecond = doc.bpm / 60
  const anySolo = doc.tracks.some((track) => track.solo)

  const sampleRate = 44100
  const OfflineCtor: typeof OfflineAudioContext =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext

  // The offline context is created up front so corrected buffers share its sample rate.
  const probe = new OfflineCtor(2, 1, sampleRate)
  const corrected = new Map<string, AudioBuffer>()
  const entries: { buffer: AudioBuffer; when: number; duration: number; gain: number; pan: number }[] = []
  let endSec = 0
  const reported = new Set<string>()

  for (const track of doc.tracks) {
    if (track.muted || (anySolo && !track.solo)) continue
    const pitchActive = track.autopitch.enabled && !track.autopitch.bypass && track.autopitch.amount > 0
    const settings = pitchActive ? buildProcessorSettings(track.autopitch, doc.keyRoot, doc.scale) : null
    for (const region of track.regions) {
      const asset = region.bufferId ? assets.get(region.bufferId) : undefined
      if (!asset) continue
      const startSec = Math.max(0, region.start / beatsPerSecond)
      const duration = Math.min(region.length / beatsPerSecond, asset.duration)
      if (duration <= 0.01) continue

      let buffer = asset.buffer
      if (settings) {
        const cacheKey = `${track.id}:${region.bufferId}:${JSON.stringify(settings)}`
        const cached = corrected.get(cacheKey)
        if (cached) {
          buffer = cached
        } else {
          try {
            buffer = renderPitchCorrectedBuffer(probe, asset.buffer, settings)
          } catch (error) {
            const message = `AutoPitch could not process "${track.name || "a track"}" during export. It was exported without correction.`
            if (!reported.has(message)) {
              reported.add(message)
              options.onEffectError?.(message)
            }
            console.log("[v0] offline AutoPitch failed, exporting dry:", error)
            buffer = asset.buffer
          }
          corrected.set(cacheKey, buffer)
        }
      }

      entries.push({
        buffer,
        when: startSec,
        duration,
        gain: dbToGain(track.volumeDb) * dbToGain(region.gainDb ?? 0),
        pan: Math.max(-1, Math.min(1, track.pan / 100)),
      })
      endSec = Math.max(endSec, startSec + duration)
    }
  }

  if (!entries.length || endSec <= 0) return null

  const frames = Math.ceil(Math.min(endSec, 3600) * sampleRate)
  const ctx = new OfflineCtor(2, frames, sampleRate)
  const master = ctx.createGain()
  master.gain.value = dbToGain(doc.masterVolumeDb)
  master.connect(ctx.destination)

  for (const entry of entries) {
    const gain = ctx.createGain()
    gain.gain.value = entry.gain
    const panner = ctx.createStereoPanner()
    panner.pan.value = entry.pan
    const source = ctx.createBufferSource()
    source.buffer = entry.buffer
    source.connect(gain)
    gain.connect(panner)
    panner.connect(master)
    source.start(entry.when, 0, entry.duration)
  }

  const rendered = await ctx.startRendering()
  return { blob: encodeWav(rendered), duration: endSec }
}
