import type { StudioDoc, Track } from "./studio-state"
import { metronomeSampleUrl, type MetronomeSoundId } from "@/lib/bandlab-official"

/** A real-time insert effect created for a single track's playback. */
export interface TrackInsertHandle {
  input: AudioNode
  output: AudioNode
  latencyFrames: number
  setAirwindowsEnabled?: (effectId: string, enabled: boolean) => void
  setAirwindowsParameter?: (effectId: string, name: string, value: number) => void
  dispose: () => void
}

export type TrackInsertFactory = (context: AudioContext, track: Track) => Promise<TrackInsertHandle | null>

interface PlaybackPlan {
  track: Track
  asset: AudioAsset
  offset: number
  duration: number
  regionStartSec: number
}

export interface AudioAsset {
  buffer: AudioBuffer
  /** normalised peak amplitude buckets used to draw the region waveform */
  peaks: Float32Array
  duration: number
}

const PEAK_BUCKETS = 2400

 
const AUDIO_ASSET_DB = "souflee-studio-audio"
const AUDIO_ASSET_STORE = "assets"
let audioAssetDbPromise: Promise<IDBDatabase> | null = null

interface StoredAudioAsset {
  id: string
  sampleRate: number
  channelData: Float32Array[]
  duration: number
}

function openAudioAssetDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser does not support local audio storage."))
  }
  if (!audioAssetDbPromise) {
    audioAssetDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(AUDIO_ASSET_DB, 1)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(AUDIO_ASSET_STORE)) {
          db.createObjectStore(AUDIO_ASSET_STORE, { keyPath: "id" })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => {
        audioAssetDbPromise = null
        reject(request.error ?? new Error("Could not open local audio storage."))
      }
      request.onblocked = () => {
        audioAssetDbPromise = null
        reject(new Error("Local audio storage is blocked by another open tab."))
      }
    })
  }
  return audioAssetDbPromise
}

/** Persist decoded PCM locally so project regions can be restored after reload. */
export async function persistAudioAsset(
  userId: string,
  bufferId: string,
  buffer: AudioBuffer,
): Promise<void> {
  const db = await openAudioAssetDb()
  const record: StoredAudioAsset = {
    id: `${userId}:${bufferId}`,
    sampleRate: buffer.sampleRate,
    duration: buffer.duration,
    channelData: Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
      new Float32Array(buffer.getChannelData(channel)),
    ),
  }
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(AUDIO_ASSET_STORE, "readwrite")
    transaction.objectStore(AUDIO_ASSET_STORE).put(record)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not save audio locally."))
    transaction.onabort = () => reject(transaction.error ?? new Error("Local audio save was interrupted."))
  })
}

/** Restore any project PCM assets that are not already present in the live audio cache. */
export async function restoreAudioAssets(
  userId: string,
  bufferIds: string[],
  audio: StudioAudio,
): Promise<number> {
  if (bufferIds.length === 0) return 0
  const missing = Array.from(new Set(bufferIds)).filter((id) => !audio.assets.has(id))
  if (missing.length === 0) return 0
  const db = await openAudioAssetDb()
  const records = await Promise.all(
    missing.map((bufferId) => new Promise<StoredAudioAsset | undefined>((resolve, reject) => {
      const request = db.transaction(AUDIO_ASSET_STORE, "readonly")
        .objectStore(AUDIO_ASSET_STORE)
        .get(`${userId}:${bufferId}`)
      request.onsuccess = () => resolve(request.result as StoredAudioAsset | undefined)
      request.onerror = () => reject(request.error ?? new Error("Could not read local audio."))
    })),
  )
  const context = audio.ensureContext()
  let restored = 0
  for (const record of records) {
    if (!record || record.channelData.length < 1 || record.channelData.length > 2) continue
    const frames = record.channelData[0]?.length ?? 0
    if (frames === 0 || record.channelData.some((channel) => channel.length !== frames)) continue
    const buffer = context.createBuffer(record.channelData.length, frames, record.sampleRate)
    record.channelData.forEach((channel, index) => buffer.copyToChannel(channel, index))
    const bufferId = record.id.slice(record.id.indexOf(":") + 1)
    audio.assets.set(bufferId, { buffer, peaks: computePeaks(buffer), duration: buffer.duration })
    restored += 1
  }
  return restored
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20)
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
  private activeInsertsByTrack = new Map<string, TrackInsertHandle>()
  private extraNodes: AudioNode[] = []
  private insertFactory: TrackInsertFactory | null = null
  private playToken = 0
  private metronomeBuffers = new Map<string, AudioBuffer>()
  private metronomePending = new Map<string, Promise<void>>()

  get context(): AudioContext | null {
    return this.ctx
  }

  setInsertFactory(factory: TrackInsertFactory | null) {
    this.insertFactory = factory
  }

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume()
    return this.ctx
  }

  async decodeFile(bufferId: string, file: File): Promise<AudioAsset> {
    const ctx = this.ensureContext()
    const data = await file.arrayBuffer()
    const buffer = await ctx.decodeAudioData(data)
    const asset: AudioAsset = { buffer, peaks: computePeaks(buffer), duration: buffer.duration }
    this.assets.set(bufferId, asset)
    return asset
  }

  assets = new Map<string, AudioAsset>()

  setTrackAirwindowsEnabled(trackId: string, effectId: string, enabled: boolean) {
    this.activeInsertsByTrack.get(trackId)?.setAirwindowsEnabled?.(effectId, enabled)
  }

  setTrackAirwindowsParameter(trackId: string, effectId: string, name: string, value: number) {
    this.activeInsertsByTrack.get(trackId)?.setAirwindowsParameter?.(effectId, name, value)
  }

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
        const offset = Math.max(0, startSec - regionStartSec)
        const duration = Math.min(regionEndSec - regionStartSec - offset, asset.duration - offset)
        if (duration <= 0.01) continue
        plans.push({ track, asset, offset, duration, regionStartSec })
      }
    }
    if (plans.length === 0) return

    const factory = this.insertFactory
    const insertTracks = factory
      ? audibleTracks.filter(
          (track) =>
            (track.autopitch?.enabled || track.airwindows?.some((effect) => effect.enabled)) &&
            track.regions.some((region) => region.bufferId && this.assets.has(region.bufferId)),
        )
      : []
    if (!factory || insertTracks.length === 0) {
      this.schedulePlayback(plans, 0, startSec, beatsPerSecond)
      return
    }

    // AutoPitch inserts load their worklet lazily; schedule once they exist.
    void (async () => {
      const created = new Map<string, TrackInsertHandle>()
      await Promise.all(
        insertTracks.map(async (track) => {
          try {
            const handle = await factory(ctx, track)
            if (handle) created.set(track.id, handle)
          } catch (error) {
            console.log("[v0] AutoPitch insert could not be created:", error)
          }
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
      this.activeInsertsByTrack = new Map(created)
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
      const { track, asset, offset, duration, regionStartSec } = plan
      const output = ensureOutput(track)
      const insert = inserts.get(track.id)
      const source = ctx.createBufferSource()
      source.buffer = asset.buffer
      if (insert) source.connect(insert.input)
      else source.connect(output)
      const when = now + Math.max(0, regionStartSec - startSec)
      source.start(when, offset, duration)
      this.sources.push(source)
    }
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
    this.activeInsertsByTrack.clear()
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

/** Renders the audible timeline to a stereo 16-bit WAV. Returns null when there is no audio to mix. */
export async function renderMixdown(
  doc: StudioDoc,
  assets: Map<string, AudioAsset>,
): Promise<{ blob: Blob; duration: number } | null> {
  const beatsPerSecond = doc.bpm / 60
  const anySolo = doc.tracks.some((track) => track.solo)
  const entries: { buffer: AudioBuffer; when: number; duration: number; gain: number; pan: number }[] = []
  let endSec = 0

  for (const track of doc.tracks) {
    if (track.muted || (anySolo && !track.solo)) continue
    for (const region of track.regions) {
      const asset = region.bufferId ? assets.get(region.bufferId) : undefined
      if (!asset) continue
      const startSec = Math.max(0, region.start / beatsPerSecond)
      const duration = Math.min(region.length / beatsPerSecond, asset.duration)
      if (duration <= 0.01) continue
      entries.push({
        buffer: asset.buffer,
        when: startSec,
        duration,
        gain: dbToGain(track.volumeDb),
        pan: Math.max(-1, Math.min(1, track.pan / 100)),
      })
      endSec = Math.max(endSec, startSec + duration)
    }
  }

  if (!entries.length || endSec <= 0) return null

  const sampleRate = 44100
  const frames = Math.ceil(Math.min(endSec, 3600) * sampleRate)
  const OfflineCtor: typeof OfflineAudioContext =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext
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
