import type { Mood, Track } from "@/lib/music-data"

interface Pattern {
  kick: number[]
  snare: number[]
  hat: number[]
  openHat?: number[]
  bass: number[]
  arp: number[]
  arpOctave: number
  arpGain: number
  lead: OscillatorType
  padType: OscillatorType
  bassType: OscillatorType
  kickGain: number
  snareGain: number
  hatGain: number
  padGain: number
  bassGain: number
  cutoff: number
}

// 16-step patterns (one bar). Step length is a sixteenth note.
const PATTERNS: Record<Mood, Pattern> = {
  dreamy: {
    kick: [0, 10],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    bass: [0, 8],
    arp: [0, 2, 3, 6, 8, 10, 11, 14],
    arpOctave: 12,
    arpGain: 0.062,
    lead: "triangle",
    padType: "sine",
    bassType: "triangle",
    kickGain: 0.68,
    snareGain: 0.24,
    hatGain: 0.06,
    padGain: 0.05,
    bassGain: 0.16,
    cutoff: 2400,
  },
  trap: {
    kick: [0, 7, 10, 14],
    snare: [4, 12],
    hat: [0, 1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15],
    bass: [0, 7, 10],
    arp: [0, 3, 6, 10, 13],
    arpOctave: 12,
    arpGain: 0.055,
    lead: "sine",
    padType: "triangle",
    bassType: "sine",
    kickGain: 0.9,
    snareGain: 0.34,
    hatGain: 0.075,
    padGain: 0.036,
    bassGain: 0.24,
    cutoff: 2000,
  },
  synthwave: {
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    bass: [0, 2, 4, 6, 8, 10, 12, 14],
    arp: [0, 2, 4, 6, 8, 10, 12, 14],
    arpOctave: 12,
    arpGain: 0.052,
    lead: "sawtooth",
    padType: "triangle",
    bassType: "sawtooth",
    kickGain: 0.82,
    snareGain: 0.36,
    hatGain: 0.09,
    padGain: 0.04,
    bassGain: 0.2,
    cutoff: 1700,
  },
  indie: {
    kick: [0, 8],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    bass: [0, 6, 8, 14],
    arp: [0, 3, 5, 7, 10, 13, 15],
    arpOctave: 12,
    arpGain: 0.066,
    lead: "triangle",
    padType: "triangle",
    bassType: "triangle",
    kickGain: 0.72,
    snareGain: 0.32,
    hatGain: 0.07,
    padGain: 0.036,
    bassGain: 0.17,
    cutoff: 2300,
  },
  hyperpop: {
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    bass: [0, 4, 8, 12],
    arp: [0, 2, 4, 6, 8, 10, 12, 14],
    arpOctave: 24,
    arpGain: 0.046,
    lead: "square",
    padType: "triangle",
    bassType: "square",
    kickGain: 0.82,
    snareGain: 0.4,
    hatGain: 0.07,
    padGain: 0.03,
    bassGain: 0.13,
    cutoff: 2600,
  },
  hiphop: {
    kick: [0, 7, 10],
    snare: [4, 12],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    openHat: [15],
    bass: [0, 7, 10],
    arp: [0, 6, 8, 14],
    arpOctave: 12,
    arpGain: 0.05,
    lead: "triangle",
    padType: "triangle",
    bassType: "sine",
    kickGain: 0.92,
    snareGain: 0.36,
    hatGain: 0.075,
    padGain: 0.032,
    bassGain: 0.24,
    cutoff: 1400,
  },
  lofi: {
    kick: [0, 10],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    bass: [0, 10],
    arp: [0, 3, 6, 9, 12, 14],
    arpOctave: 12,
    arpGain: 0.058,
    lead: "sine",
    padType: "triangle",
    bassType: "triangle",
    kickGain: 0.66,
    snareGain: 0.24,
    hatGain: 0.055,
    padGain: 0.05,
    bassGain: 0.17,
    cutoff: 1100,
  },
  rnb: {
    kick: [0, 6, 10],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    bass: [0, 6, 10],
    arp: [0, 4, 7, 10, 14],
    arpOctave: 12,
    arpGain: 0.058,
    lead: "sine",
    padType: "sine",
    bassType: "triangle",
    kickGain: 0.76,
    snareGain: 0.26,
    hatGain: 0.06,
    padGain: 0.048,
    bassGain: 0.2,
    cutoff: 2100,
  },
}

// Imaj7 – vi7 – IVmaj7 – V7, relative to the track root
const PROGRESSION = [
  [0, 4, 7, 11],
  [-3, 0, 4, 7],
  [-7, -3, 0, 4],
  [-5, -1, 2, 6],
]

function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12)
}

/**
 * Tiny generative preview player: every track loops a short chord progression with
 * drums and an arpeggio driven by its mood, tempo and key. No audio files required.
 */
export class PreviewSynth {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private nextStepTime = 0
  private stepIndex = 0
  private track: Track | null = null
  private volume = 0.75
  private playing = false

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(this.ctx.destination)
      const length = Math.floor(this.ctx.sampleRate * 0.4)
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
      this.noise = buffer
    }
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {})
    return this.ctx
  }

  private targetGain(): number {
    return this.volume * 0.85
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value))
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.playing ? this.targetGain() : 0, this.ctx.currentTime, 0.04)
    }
  }

  start(track: Track, offsetSeconds: number) {
    this.stop()
    try {
      const ctx = this.ensureContext()
      this.track = track
      this.playing = true
      const stepDur = 60 / track.bpm / 4
      this.stepIndex = Math.max(0, Math.floor(offsetSeconds / stepDur))
      this.nextStepTime = ctx.currentTime + 0.06
      if (this.master) {
        this.master.gain.cancelScheduledValues(ctx.currentTime)
        this.master.gain.setValueAtTime(0, ctx.currentTime)
        this.master.gain.linearRampToValueAtTime(this.targetGain(), ctx.currentTime + 0.05)
      }
      this.timer = setInterval(() => this.tick(), 40)
      this.tick()
    } catch {
      // Audio is a progressive enhancement; the player UI keeps working without it.
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.playing = false
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime)
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02)
    }
  }

  dispose() {
    this.stop()
    void this.ctx?.close().catch(() => {})
    this.ctx = null
    this.master = null
  }

  private tick() {
    const ctx = this.ctx
    const track = this.track
    if (!ctx || !track || !this.playing) return
    const stepDur = 60 / track.bpm / 4
    // If the tab was throttled, jump the pattern forward instead of flooding the graph.
    if (this.nextStepTime < ctx.currentTime - 0.5) {
      const skipped = Math.ceil((ctx.currentTime - this.nextStepTime) / stepDur)
      this.stepIndex += skipped
      this.nextStepTime += skipped * stepDur
    }
    while (this.nextStepTime < ctx.currentTime + 0.14) {
      this.schedule(track, this.stepIndex, this.nextStepTime)
      this.stepIndex++
      this.nextStepTime += stepDur
    }
  }

  private schedule(track: Track, step: number, time: number) {
    const pattern = PATTERNS[track.mood]
    const stepDur = 60 / track.bpm / 4
    const position = step % 16
    const bar = Math.floor(step / 16) % PROGRESSION.length
    const chord = PROGRESSION[bar].map((interval) => interval + track.root)

    if (position === 0) {
      for (const note of chord) {
        this.tone(time, midiToFreq(note), stepDur * 16 * 0.94, pattern.padGain, pattern.padType, 0.3, 1000)
      }
    }
    if (pattern.kick.includes(position)) this.kick(time, pattern.kickGain)
    if (pattern.snare.includes(position)) this.snare(time, pattern.snareGain)
    if (pattern.hat.includes(position)) this.hat(time, pattern.hatGain, false)
    if (pattern.openHat?.includes(position)) this.hat(time, pattern.hatGain * 1.6, true)
    if (pattern.bass.includes(position)) {
      this.tone(time, midiToFreq(chord[0] - 24), stepDur * 2.4, pattern.bassGain, pattern.bassType, 0.012, 460)
    }
    if (pattern.arp.includes(position)) {
      const note = chord[(step + bar) % chord.length] + pattern.arpOctave
      this.tone(time, midiToFreq(note), stepDur * 1.9, pattern.arpGain, pattern.lead, 0.012, pattern.cutoff)
    }
  }

  private tone(
    time: number,
    frequency: number,
    duration: number,
    gain: number,
    type: OscillatorType,
    attack: number,
    cutoff: number,
  ) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    osc.type = type
    osc.frequency.setValueAtTime(frequency, time)
    filter.type = "lowpass"
    filter.frequency.setValueAtTime(cutoff, time)
    amp.gain.setValueAtTime(0.0001, time)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    osc.connect(filter)
    filter.connect(amp)
    amp.connect(master)
    osc.start(time)
    osc.stop(time + duration + 0.05)
  }

  private kick(time: number, gain: number) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master) return
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(150, time)
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.12)
    amp.gain.setValueAtTime(0.0001, time)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.28)
    osc.connect(amp)
    amp.connect(master)
    osc.start(time)
    osc.stop(time + 0.32)
  }

  private noiseBurst(time: number, gain: number, decay: number, filterType: BiquadFilterType, cutoff: number) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master || !this.noise) return
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(cutoff, time)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, time)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + 0.004)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + decay)
    source.connect(filter)
    filter.connect(amp)
    amp.connect(master)
    source.start(time)
    source.stop(time + decay + 0.05)
  }

  private snare(time: number, gain: number) {
    this.noiseBurst(time, gain, 0.17, "bandpass", 1900)
  }

  private hat(time: number, gain: number, open: boolean) {
    this.noiseBurst(time, gain, open ? 0.16 : 0.04, "highpass", 7600)
  }
}
