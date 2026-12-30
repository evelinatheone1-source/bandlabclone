import { DEFAULT_AUTOPITCH_SETTINGS } from "@/src/audio/autopitch/types"
import { BASE_PX_PER_BEAT, TRACK_COLORS, type Region, type StudioDoc, type Track } from "./studio-state"
import { DEFAULT_FX_LIBRARY } from "./mobile/fx-presets"
import type { StudioAudio } from "./studio-audio"

/** Demo song that opens on first visit; its ruler, clips and waveforms are traced from the iOS capture. */
export const DEMO_BPM = 130
export const DEMO_PLAYHEAD_BEATS = 350.5
export const DEMO_SELECTED_REGION_ID = "region-lead-a"

const REGION_LEAD_A = "region-lead-a"
const REGION_HARMONY_E = "region-harmony-e"

type VoiceKind = "voice" | "percussion" | "pad"

interface DemoClip {
  regionId: string
  bufferId: string
  kind: VoiceKind
  /** Peak envelope, two base36 digits (00..2r = 0..99%) per bucket. */
  peaks: string
}

// Envelopes are sampled from the reference capture at one bucket per 2 device pixels.
const DEMO_CLIPS: DemoClip[] = [
  {
    regionId: "region-vocal",
    bufferId: "demo-vocal",
    kind: "voice",
    peaks:
      "0101010101010101010101010101010101010101010101010101010101010101010101010101110z0s0l0c0201010101010t1f18100y0x0w0u0t0k0909090909090l1f1k19141110100x0s0i0c0c0c0e0f0f0f0g1a1r1c110y0z110u0i0j0l0i0h0h0i0k0y1k1h160y0s0v0x0u0v12141312110y0w11141716120z0y0w0v0v0v0w0x0w0w0z1216141012131110141615141415171412141614131514101113151717161616171818140y0q0h0g0e0b080201010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101080d0f0g0g0g0g0f0e0f0g0h0i0j0k0l0m0m0m0n0l0g0h0l0k0h0g0f0c0a070202020101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101121w1w1s1e0w0d02020z1z211z1d0t010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101",
  },
  {
    regionId: REGION_LEAD_A,
    bufferId: "demo-lead-a",
    kind: "voice",
    peaks:
      "0202020202020202020202021r282a2d2f2h2h1y1j1e1d1e1b16131110101214151718140w0v0u0s0o0k0h0g0e0d0c0c0a0807020202020202020202020202020202020202020202020202020202",
  },
  {
    regionId: "region-lead-b",
    bufferId: "demo-lead-b",
    kind: "percussion",
    peaks:
      "010101010101010101010101070v1k292h2f261q212g2h2h2e291y1q1n1w282a2d2f2f2b2926211s160c01010b0p1u2l2n2n2k2j2h2c2716070101010b0r1i2f2h2e2e2d2a27251z1n120a0101080k1t2m2i2f2g2c26282a27221v1p1n1l1h1d160r0c0201010g1m2a2h2j2h2i2i2a221v1n1a0u0b0101020a1i2k2k2i2h2c251x1q1k1e0u0b0201020m1j1x2222211u1o1r1t1s1p1m1i1e1c1a19181715110y0y0y0y0x0x0y1010111316181817161615141312100x0v0t0s0n0h0c0202020101020201010101010101010101010101010101010101",
  },
  {
    regionId: "region-lead-c",
    bufferId: "demo-lead-c",
    kind: "pad",
    peaks:
      "010102090c0e0e0f0g0i0j0j0i0j0j0h0g0e0c0c0a070202020202020102080a0a0a0a0a0a0c0c0c0b0b010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101",
  },
  {
    regionId: "region-harmony-d",
    bufferId: "demo-harmony-d",
    kind: "pad",
    peaks:
      "0101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010r0r0r0r0r0r0s0s0s0r0s0s0s0s0r0r0r0s0t0s0s0s0t0u0t0t0t0t0t0s0s0s0r0r0r0r0s0r0r0p0o0p0p0p0p0o0o0o0p0q0q0r0s0t0u0t0t0t0t0t0s0r0p0q0q0q0r0r0r0r0r0r0r0r0q0r0s0t0t0t0s0s0r0r0r0r0r0q0q0p0o0n0m0l0l0l0l0k0k0j0k0j0j0j0i0i0h0h0g0g0f0e0e0e0d0c0c0b0a080702010101010101010101010101010101010101010101010101010101010101010101010101",
  },
  {
    regionId: REGION_HARMONY_E,
    bufferId: "demo-harmony-e",
    kind: "voice",
    peaks:
      "01010101010101010101010d1i282a2c2e2h2i1z1j1e1d1e1b16131110101213151618140x0v0u0s0p0l0h0g0g0e0d0c0a0807020202020202020202070201010102020101010101010101010101",
  },
]

const CLIP_BY_BUFFER = new Map(DEMO_CLIPS.map((clip) => [clip.bufferId, clip]))

function decodePeaks(encoded: string): Float32Array {
  const count = Math.floor(encoded.length / 2)
  const peaks = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    peaks[i] = parseInt(encoded.slice(i * 2, i * 2 + 2), 36) / 99
  }
  return peaks
}

function emptyTrack(
  id: string,
  name: string,
  color: string,
  kind: Track["kind"],
  reverb: number,
  fxPresetId: string,
): Track {
  return {
    id,
    name,
    color,
    kind,
    muted: false,
    solo: false,
    volumeDb: 0,
    pan: 0,
    reverb,
    collapsed: false,
    regions: [],
    autopitch: { ...DEFAULT_AUTOPITCH_SETTINGS },
    fxPresetId,
  }
}

function demoRegion(clip: DemoClip, start: number, length: number, linkedTo?: string): Region {
  return {
    id: clip.regionId,
    name: "",
    start,
    length,
    bufferId: clip.bufferId,
    ...(linkedTo ? { linkedTo } : {}),
  }
}

export function createDemoDoc(): StudioDoc {
  const [vocal, leadA, leadB, leadC, harmonyD, harmonyE] = DEMO_CLIPS
  const tracks: Track[] = [
    {
      ...emptyTrack("track-1", "Vocal", TRACK_COLORS[5], "voice", 0, "phone-mic"),
      regions: [demoRegion(vocal, 343.0, 21.0)],
    },
    {
      ...emptyTrack("track-2", "Lead", TRACK_COLORS[0], "voice", 30, "looks-can-kill"),
      regions: [demoRegion(leadA, 349.02, 2.3), demoRegion(leadB, 351.51, 6.3), demoRegion(leadC, 357.99, 3.2)],
    },
    {
      ...emptyTrack("track-3", "Harmony", TRACK_COLORS[0], "voice", 22, "rnb"),
      regions: [demoRegion(harmonyD, 342.0, 6.69), demoRegion(harmonyE, 350.33, 2.3, REGION_LEAD_A)],
    },
    emptyTrack("track-4", "Guitar", TRACK_COLORS[2], "audio", 18, "hypevox"),
    emptyTrack("track-5", "Bass", TRACK_COLORS[6], "audio", 12, "west-dubai"),
  ]

  return {
    name: "Midnight Drive",
    bpm: DEMO_BPM,
    keyRoot: 0,
    scale: "Major",
    masterVolumeDb: 0,
    pxPerBeat: BASE_PX_PER_BEAT,
    snap: true,
    metronome: false,
    metronomeSound: "sineburst",
    cycle: false,
    cycleStart: 0,
    cycleEnd: 4,
    playhead: DEMO_PLAYHEAD_BEATS,
    selectedTrackId: "track-2",
    projectBars: 128,
    tracks,
    fx: DEFAULT_FX_LIBRARY,
  }
}

const SYNTH_RATE = 8000

function synthesizeBuffer(context: OfflineAudioContext, peaks: Float32Array, duration: number, kind: VoiceKind) {
  const length = Math.max(1, Math.ceil(duration * SYNTH_RATE))
  const buffer = context.createBuffer(1, length, SYNTH_RATE)
  const data = buffer.getChannelData(0)
  let phase = 0
  let noiseState = 1234567
  for (let i = 0; i < length; i++) {
    const t = i / SYNTH_RATE
    const pos = (i / length) * (peaks.length - 1)
    const low = Math.floor(pos)
    const high = Math.min(peaks.length - 1, low + 1)
    const envelope = peaks[low] + (peaks[high] - peaks[low]) * (pos - low)
    let carrier: number
    if (kind === "percussion") {
      noiseState = (noiseState * 1103515245 + 12345) & 0x7fffffff
      const noise = (noiseState / 0x7fffffff) * 2 - 1
      phase += (2 * Math.PI * (64 + 40 * Math.exp(-t * 9))) / SYNTH_RATE
      carrier = Math.sin(phase) * 0.65 + noise * 0.35
    } else if (kind === "pad") {
      phase += (2 * Math.PI * (196 + 12 * Math.sin(2 * Math.PI * 0.6 * t))) / SYNTH_RATE
      carrier = Math.sin(phase) * 0.6 + Math.sin(phase * 1.5) * 0.25 + Math.sin(phase * 2) * 0.12
    } else {
      const frequency = 207 + 23 * Math.sin(2 * Math.PI * 4.4 * t) + 14 * Math.sin(2 * Math.PI * 0.8 * t)
      phase += (2 * Math.PI * frequency) / SYNTH_RATE
      carrier = (Math.sin(phase) * 0.62 + Math.sin(phase * 2) * 0.24 + Math.sin(phase * 3) * 0.1) * (0.78 + 0.22 * Math.sin(2 * Math.PI * 5.6 * t))
    }
    data[i] = envelope * carrier * 0.9
  }
  return buffer
}

/** Regenerates the in-memory audio for demo clips so they can be played, trimmed and arranged. */
export function ensureDemoAssets(audio: StudioAudio, doc: StudioDoc) {
  if (typeof window === "undefined") return
  const Offline: typeof OfflineAudioContext | undefined =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext
  if (!Offline) return
  const context = new Offline(1, 1, SYNTH_RATE)

  for (const track of doc.tracks) {
    for (const region of track.regions) {
      const clip = region.bufferId ? CLIP_BY_BUFFER.get(region.bufferId) : undefined
      if (!clip || !region.bufferId || audio.assets.has(region.bufferId)) continue
      const peaks = decodePeaks(clip.peaks)
      const duration = Math.max(0.35, (region.length * 60) / DEMO_BPM)
      const buffer = synthesizeBuffer(context, peaks, duration, clip.kind)
      audio.assets.set(region.bufferId, { buffer, peaks, duration })
    }
  }
}
