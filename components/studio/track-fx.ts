import type { TrackInsertHandle } from "./studio-audio"
import { effectDef, type FxChainItem, type FxPreset } from "./mobile/fx-presets"

// Turns a preset's effect chain into a live Web Audio graph. Every node lives and dies with one
// playback run, so moving a clip to a track with another preset changes its sound on the next play.

interface Stage {
  input: AudioNode
  output: AudioNode
}

const IR_CACHE = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()
const GATE_MODULE = new WeakMap<BaseAudioContext, Promise<boolean>>()

const numberParam = (params: Record<string, number>, key: string, fallback: number) => {
  const value = params[key]
  return Number.isFinite(value) ? value : fallback
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const dbToGain = (db: number) => Math.pow(10, db / 20)

/** Short decaying noise burst used as a convolution reverb impulse. */
function impulse(ctx: BaseAudioContext, seconds: number, damp: number, brightness: number): AudioBuffer {
  let cache = IR_CACHE.get(ctx)
  if (!cache) {
    cache = new Map()
    IR_CACHE.set(ctx, cache)
  }
  const key = `${seconds.toFixed(2)}:${damp}:${brightness}`
  const cached = cache.get(key)
  if (cached) return cached

  const rate = ctx.sampleRate
  const length = Math.max(1, Math.floor(rate * seconds))
  const buffer = ctx.createBuffer(2, length, rate)
  const smoothing = 0.3 + brightness * 0.65
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let lowpass = 0
    for (let i = 0; i < length; i++) {
      const position = i / length
      const noise = Math.random() * 2 - 1
      lowpass += (noise - lowpass) * smoothing
      data[i] = lowpass * Math.pow(1 - position, damp)
    }
  }
  cache.set(key, buffer)
  return buffer
}

export function loadGateWorklet(ctx: BaseAudioContext): Promise<boolean> {
  if (typeof AudioWorkletNode === "undefined" || !ctx.audioWorklet) return Promise.resolve(false)
  let pending = GATE_MODULE.get(ctx)
  if (!pending) {
    pending = ctx.audioWorklet
      .addModule("/worklets/noise-gate.js")
      .then(() => true)
      .catch((error) => {
        console.log("[v0] noise-gate worklet could not load:", error)
        return false
      })
    GATE_MODULE.set(ctx, pending)
  }
  return pending
}

function tanhCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 1024
  const curve = new Float32Array(new ArrayBuffer(samples * 4))
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1
    curve[i] = Math.tanh(drive * x) / Math.tanh(drive)
  }
  return curve
}

function buildStage(ctx: AudioContext, item: FxChainItem, nodes: AudioNode[], gateReady: boolean): Stage | null {
  const own = <T extends AudioNode>(node: T): T => {
    nodes.push(node)
    return node
  }
  const input = own(ctx.createGain())
  const output = own(ctx.createGain())
  const p = item.params

  switch (item.effectId) {
    case "noise-gate": {
      if (gateReady && typeof AudioWorkletNode !== "undefined") {
        const gate = own(
          new AudioWorkletNode(ctx, "noise-gate", {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            outputChannelCount: [2],
            channelCount: 2,
            channelCountMode: "explicit",
          }),
        )
        gate.parameters.get("thresholdDb")!.value = clamp(numberParam(p, "threshold", -46.3), -80, -6)
        gate.parameters.get("attackMs")!.value = clamp(numberParam(p, "attack", 4), 0, 100)
        gate.parameters.get("releaseMs")!.value = clamp(numberParam(p, "release", 441), 10, 2000)
        input.connect(gate)
        gate.connect(output)
      } else {
        input.connect(output)
      }
      return { input, output }
    }

    case "vocal-verb": {
      const mix = clamp(numberParam(p, "mix", 28) / 100, 0, 1)
      const decay = clamp(numberParam(p, "decay", 1.8), 0.2, 8)
      const size = clamp(numberParam(p, "size", 45), 0, 100)
      const predelay = clamp(numberParam(p, "predelay", 24), 0, 200) / 1000
      const dry = own(ctx.createGain())
      const wet = own(ctx.createGain())
      wet.gain.value = mix
      const pre = own(ctx.createDelay(0.6))
      pre.delayTime.value = predelay
      const convolver = own(ctx.createConvolver())
      convolver.buffer = impulse(ctx, clamp(decay * (0.6 + size / 100), 0.2, 6), 2.4, 0.3)
      input.connect(dry)
      dry.connect(output)
      input.connect(pre)
      pre.connect(convolver)
      convolver.connect(wet)
      wet.connect(output)
      return { input, output }
    }

    case "shimmer": {
      const mix = clamp(numberParam(p, "mix", 25) / 100, 0, 1)
      const decay = clamp(numberParam(p, "decay", 3.6), 0.5, 12)
      const shimmer = clamp(numberParam(p, "shimmer", 35) / 100, 0, 1)
      const modulation = clamp(numberParam(p, "modulation", 40) / 100, 0, 1)
      const dry = own(ctx.createGain())
      const wet = own(ctx.createGain())
      wet.gain.value = mix
      const convolver = own(ctx.createConvolver())
      convolver.buffer = impulse(ctx, clamp(decay, 0.5, 6), 1.7, 0.9)
      const delay = own(ctx.createDelay(0.3))
      delay.delayTime.value = 0.045
      const highpass = own(ctx.createBiquadFilter())
      highpass.type = "highpass"
      highpass.frequency.value = 900
      const feedback = own(ctx.createGain())
      feedback.gain.value = 0.2 + shimmer * 0.35
      const sparkle = own(ctx.createGain())
      sparkle.gain.value = shimmer * 0.9
      const lfo = own(ctx.createOscillator())
      lfo.frequency.value = 0.15 + modulation * 0.6
      const lfoDepth = own(ctx.createGain())
      lfoDepth.gain.value = 0.0008 + modulation * 0.002
      lfo.connect(lfoDepth)
      lfoDepth.connect(delay.delayTime)
      lfo.start()
      input.connect(dry)
      dry.connect(output)
      input.connect(convolver)
      convolver.connect(wet)
      input.connect(delay)
      delay.connect(highpass)
      highpass.connect(sparkle)
      sparkle.connect(wet)
      highpass.connect(feedback)
      feedback.connect(delay)
      wet.connect(output)
      return { input, output }
    }

    case "visual-eq": {
      const low = own(ctx.createBiquadFilter())
      low.type = "lowshelf"
      low.frequency.value = 140
      low.gain.value = clamp(numberParam(p, "low", -1.5), -12, 12)
      const mid = own(ctx.createBiquadFilter())
      mid.type = "peaking"
      mid.frequency.value = 1200
      mid.Q.value = 1
      mid.gain.value = clamp(numberParam(p, "mid", 0), -12, 12)
      const high = own(ctx.createBiquadFilter())
      high.type = "highshelf"
      high.frequency.value = 6000
      high.gain.value = clamp(numberParam(p, "high", 2), -12, 12)
      const air = own(ctx.createBiquadFilter())
      air.type = "highshelf"
      air.frequency.value = 11000
      air.gain.value = (clamp(numberParam(p, "air", 30), 0, 100) / 100) * 6
      input.connect(low)
      low.connect(mid)
      mid.connect(high)
      high.connect(air)
      air.connect(output)
      return { input, output }
    }

    case "multi-band-comp": {
      const threshold = clamp(numberParam(p, "threshold", -18), -60, 0)
      const addBand = (filter: BiquadFilterNode, amount: number) => {
        const compressor = own(ctx.createDynamicsCompressor())
        compressor.threshold.value = threshold
        compressor.ratio.value = 1 + (clamp(amount, 0, 100) / 100) * 7
        compressor.knee.value = 8
        compressor.attack.value = 0.008
        compressor.release.value = 0.12
        filter.connect(compressor)
        compressor.connect(output)
      }
      const low = own(ctx.createBiquadFilter())
      low.type = "lowpass"
      low.frequency.value = 260
      low.Q.value = 0.7
      const midIn = own(ctx.createBiquadFilter())
      midIn.type = "highpass"
      midIn.frequency.value = 260
      midIn.Q.value = 0.7
      const midOut = own(ctx.createBiquadFilter())
      midOut.type = "lowpass"
      midOut.frequency.value = 3200
      midOut.Q.value = 0.7
      const high = own(ctx.createBiquadFilter())
      high.type = "highpass"
      high.frequency.value = 3200
      high.Q.value = 0.7
      input.connect(low)
      addBand(low, numberParam(p, "low", 35))
      input.connect(midIn)
      midIn.connect(midOut)
      addBand(midOut, numberParam(p, "mid", 50))
      input.connect(high)
      addBand(high, numberParam(p, "high", 40))
      return { input, output }
    }

    case "clean-limiter": {
      const ceiling = clamp(numberParam(p, "ceiling", -0.3), -6, 0)
      const release = clamp(numberParam(p, "release", 60), 1, 500) / 1000
      const drive = clamp(numberParam(p, "drive", 20), 0, 100)
      const pre = own(ctx.createGain())
      pre.gain.value = 1 + (drive / 100) * 2.5
      const compressor = own(ctx.createDynamicsCompressor())
      const threshold = Math.max(-24, ceiling - 0.5)
      compressor.threshold.value = threshold
      compressor.ratio.value = 20
      compressor.knee.value = 0
      compressor.attack.value = 0.001
      compressor.release.value = release
      const post = own(ctx.createGain())
      post.gain.value = dbToGain(ceiling - threshold)
      input.connect(pre)
      pre.connect(compressor)
      compressor.connect(post)
      post.connect(output)
      return { input, output }
    }

    case "eq3-m": {
      const low = own(ctx.createBiquadFilter())
      low.type = "lowshelf"
      low.frequency.value = 200
      low.gain.value = clamp(numberParam(p, "low", -2), -12, 12)
      const mid = own(ctx.createBiquadFilter())
      mid.type = "peaking"
      mid.frequency.value = 1000
      mid.Q.value = 1
      mid.gain.value = clamp(numberParam(p, "mid", 0), -12, 12)
      const high = own(ctx.createBiquadFilter())
      high.type = "highshelf"
      high.frequency.value = 4000
      high.gain.value = clamp(numberParam(p, "high", 1.5), -12, 12)
      input.connect(low)
      low.connect(mid)
      mid.connect(high)
      high.connect(output)
      return { input, output }
    }

    case "tape-sat": {
      const drive = clamp(numberParam(p, "drive", 32), 0, 100)
      const warmth = clamp(numberParam(p, "warmth", 58), 0, 100)
      const tone = clamp(numberParam(p, "tone", 50), 0, 100)
      const mix = clamp(numberParam(p, "mix", 100), 0, 100) / 100
      const dry = own(ctx.createGain())
      dry.gain.value = 1 - mix
      const wet = own(ctx.createGain())
      wet.gain.value = mix
      const pre = own(ctx.createGain())
      pre.gain.value = 1 + (drive / 100) * 4
      const shaper = own(ctx.createWaveShaper())
      shaper.curve = tanhCurve(1.4 + drive / 45)
      shaper.oversample = "2x"
      const low = own(ctx.createBiquadFilter())
      low.type = "peaking"
      low.frequency.value = 320
      low.Q.value = 0.7
      low.gain.value = (warmth / 100) * 5
      const high = own(ctx.createBiquadFilter())
      high.type = "highshelf"
      high.frequency.value = 3200
      high.gain.value = ((tone - 50) / 50) * 4
      const level = own(ctx.createGain())
      level.gain.value = 0.55
      input.connect(dry)
      dry.connect(output)
      input.connect(pre)
      pre.connect(shaper)
      shaper.connect(low)
      low.connect(high)
      high.connect(level)
      level.connect(wet)
      wet.connect(output)
      return { input, output }
    }

    case "de-esser": {
      const frequency = clamp(numberParam(p, "frequency", 7.2), 4, 12) * 1000
      const amount = clamp(numberParam(p, "amount", 45), 0, 100) / 100
      const cut = own(ctx.createBiquadFilter())
      cut.type = "peaking"
      cut.frequency.value = frequency
      cut.Q.value = 2.4
      cut.gain.value = -amount * 10
      input.connect(cut)
      cut.connect(output)
      return { input, output }
    }

    case "studio-comp": {
      const compressor = own(ctx.createDynamicsCompressor())
      compressor.threshold.value = clamp(numberParam(p, "threshold", -22), -60, 0)
      compressor.ratio.value = clamp(numberParam(p, "ratio", 3.5), 1, 20)
      compressor.attack.value = clamp(numberParam(p, "attack", 8), 0, 100) / 1000
      compressor.release.value = clamp(numberParam(p, "release", 90), 5, 500) / 1000
      const makeup = own(ctx.createGain())
      makeup.gain.value = dbToGain(clamp(numberParam(p, "makeup", 2), 0, 12))
      input.connect(compressor)
      compressor.connect(makeup)
      makeup.connect(output)
      return { input, output }
    }

    case "vocal-boost": {
      const amount = clamp(numberParam(p, "amount", 50), 0, 100) / 100
      const presence = own(ctx.createBiquadFilter())
      presence.type = "peaking"
      presence.frequency.value = 2800
      presence.Q.value = 1
      presence.gain.value = amount * 4
      const air = own(ctx.createBiquadFilter())
      air.type = "highshelf"
      air.frequency.value = 9000
      air.gain.value = amount * 3.5
      const compressor = own(ctx.createDynamicsCompressor())
      compressor.threshold.value = -18
      compressor.ratio.value = 1 + amount * 3
      compressor.attack.value = 0.005
      compressor.release.value = 0.12
      const makeup = own(ctx.createGain())
      makeup.gain.value = 1 + amount * 0.3
      input.connect(presence)
      presence.connect(air)
      air.connect(compressor)
      compressor.connect(makeup)
      makeup.connect(output)
      return { input, output }
    }

    case "magic-switch": {
      const amount = clamp(numberParam(p, "amount", 40), 0, 100) / 100
      const compressor = own(ctx.createDynamicsCompressor())
      compressor.threshold.value = -20
      compressor.ratio.value = 2 + amount * 2
      compressor.attack.value = 0.006
      compressor.release.value = 0.14
      const air = own(ctx.createBiquadFilter())
      air.type = "highshelf"
      air.frequency.value = 8000
      air.gain.value = amount * 4
      const convolver = own(ctx.createConvolver())
      convolver.buffer = impulse(ctx, 1.1, 2.6, 0.45)
      const wet = own(ctx.createGain())
      wet.gain.value = amount * 0.35
      const dry = own(ctx.createGain())
      input.connect(compressor)
      compressor.connect(air)
      air.connect(dry)
      dry.connect(output)
      air.connect(convolver)
      convolver.connect(wet)
      wet.connect(output)
      return { input, output }
    }

    case "exciter": {
      const amount = clamp(numberParam(p, "amount", 35), 0, 100) / 100
      const tone = clamp(numberParam(p, "tone", 60), 0, 100) / 100
      const dry = own(ctx.createGain())
      const wet = own(ctx.createGain())
      wet.gain.value = amount * 0.8
      const highpass = own(ctx.createBiquadFilter())
      highpass.type = "highpass"
      highpass.frequency.value = 1600 + tone * 2200
      const shaper = own(ctx.createWaveShaper())
      shaper.curve = tanhCurve(1 + amount * 1.6)
      shaper.oversample = "2x"
      input.connect(dry)
      dry.connect(output)
      input.connect(highpass)
      highpass.connect(shaper)
      shaper.connect(wet)
      wet.connect(output)
      return { input, output }
    }

    case "british-amp": {
      const gain = clamp(numberParam(p, "gain", 62), 0, 100) / 100
      const drive = clamp(numberParam(p, "drive", 40), 0, 100) / 100
      const pre = own(ctx.createGain())
      pre.gain.value = 1 + gain * 8 + drive * 5
      const shaper = own(ctx.createWaveShaper())
      shaper.curve = tanhCurve(2.5 + gain * 4 + drive * 2)
      shaper.oversample = "4x"
      const cabinet = own(ctx.createBiquadFilter())
      cabinet.type = "lowpass"
      cabinet.frequency.value = 4600
      const bass = own(ctx.createBiquadFilter())
      bass.type = "lowshelf"
      bass.frequency.value = 140
      bass.gain.value = ((clamp(numberParam(p, "bass", 45), 0, 100) - 50) / 50) * 8
      const mid = own(ctx.createBiquadFilter())
      mid.type = "peaking"
      mid.frequency.value = 850
      mid.Q.value = 0.8
      mid.gain.value = ((clamp(numberParam(p, "mid", 60), 0, 100) - 50) / 50) * 8
      const treble = own(ctx.createBiquadFilter())
      treble.type = "highshelf"
      treble.frequency.value = 3000
      treble.gain.value = ((clamp(numberParam(p, "treble", 55), 0, 100) - 50) / 50) * 8
      const level = own(ctx.createGain())
      level.gain.value = 0.4
      input.connect(pre)
      pre.connect(shaper)
      shaper.connect(cabinet)
      cabinet.connect(bass)
      bass.connect(mid)
      mid.connect(treble)
      treble.connect(level)
      level.connect(output)
      return { input, output }
    }

    case "clean-tube": {
      const gain = clamp(numberParam(p, "gain", 38), 0, 100) / 100
      const drive = clamp(numberParam(p, "drive", 18), 0, 100) / 100
      const tone = clamp(numberParam(p, "tone", 50), 0, 100) / 100
      const pre = own(ctx.createGain())
      pre.gain.value = 1 + gain * 2.5 + drive * 2
      const shaper = own(ctx.createWaveShaper())
      shaper.curve = tanhCurve(1.1 + drive * 2.4)
      shaper.oversample = "2x"
      const high = own(ctx.createBiquadFilter())
      high.type = "highshelf"
      high.frequency.value = 2400
      high.gain.value = (tone - 0.5) * 12
      const level = own(ctx.createGain())
      level.gain.value = 0.7
      input.connect(pre)
      pre.connect(shaper)
      shaper.connect(high)
      high.connect(level)
      level.connect(output)
      return { input, output }
    }

    default:
      return null
  }
}

export async function createTrackFxHandle(ctx: AudioContext, preset: FxPreset): Promise<TrackInsertHandle | null> {
  const chain = preset.chain.filter((item) => item.enabled && effectDef(item.effectId))
  if (chain.length === 0) return null
  const blend = clamp(preset.blend, 0, 100) / 100
  if (blend <= 0.001) return null

  const gateReady = chain.some((item) => item.effectId === "noise-gate") ? await loadGateWorklet(ctx) : false

  try {
    const nodes: AudioNode[] = []
    const input = ctx.createGain()
    const output = ctx.createGain()
    const dry = ctx.createGain()
    const wet = ctx.createGain()
    dry.gain.value = 1 - blend
    wet.gain.value = blend
    nodes.push(input, output, dry, wet)
    input.connect(dry)
    dry.connect(output)

    let cursor: AudioNode = input
    for (const item of chain) {
      const stage = buildStage(ctx, item, nodes, gateReady)
      if (!stage) continue
      cursor.connect(stage.input)
      cursor = stage.output
    }
    cursor.connect(wet)
    wet.connect(output)

    return {
      input,
      output,
      latencyFrames: 0,
      dispose: () => {
        for (const node of nodes) {
          try {
            if ("frequency" in node && typeof (node as OscillatorNode).stop === "function") {
              ;(node as OscillatorNode).stop()
            }
          } catch {
            // already stopped
          }
          try {
            node.disconnect()
          } catch {
            // already disconnected
          }
        }
      },
    }
  } catch (error) {
    console.log("[v0] Could not build the track FX chain:", error)
    return null
  }
}
