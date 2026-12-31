/**
 * Offline AutoPitch renderer used by the WAV mixdown. It feeds the exact same PitchCorrectionCore
 * as the live AudioWorklet, pre-rolls its fixed latency, and returns a timeline-aligned buffer.
 */

import { PITCH_LATENCY_FRAMES, PitchCorrectionCore } from "./pitchDsp"
import type { AutoPitchProcessorSettings } from "./types"

const BLOCK = 128

export function renderPitchCorrectedBuffer(
  context: BaseAudioContext,
  buffer: AudioBuffer,
  settings: AutoPitchProcessorSettings,
): AudioBuffer {
  const channels = Math.min(2, Math.max(1, buffer.numberOfChannels)) as 1 | 2
  const output = context.createBuffer(channels, buffer.length, buffer.sampleRate)
  const core = new PitchCorrectionCore(buffer.sampleRate, channels, settings)
  // Input starts after one latency of zero pre-roll so the vocoder can fill its analysis window;
  // the core delays its output by one more latency, which is discarded from the timeline.
  const preRoll = PITCH_LATENCY_FRAMES
  const discard = PITCH_LATENCY_FRAMES * 2
  const totalFrames = buffer.length + discard

  const blockInput: Float32Array[] = [new Float32Array(BLOCK), new Float32Array(BLOCK)]
  const blockOutput: Float32Array[] = [new Float32Array(BLOCK), new Float32Array(BLOCK)]
  const sources: Float32Array[] = []
  const targets: Float32Array[] = []
  for (let channel = 0; channel < channels; channel++) {
    sources.push(buffer.getChannelData(channel))
    targets.push(output.getChannelData(channel))
  }

  for (let blockStart = 0; blockStart < totalFrames; blockStart += BLOCK) {
    const frames = Math.min(BLOCK, totalFrames - blockStart)
    for (let channel = 0; channel < channels; channel++) {
      const source = sources[channel]
      const input = blockInput[channel]
      for (let i = 0; i < frames; i++) {
        const sourceIndex = blockStart + i - preRoll
        input[i] = sourceIndex >= 0 && sourceIndex < source.length ? source[sourceIndex] : 0
      }
    }
    core.processBlock(blockInput, blockOutput, frames)
    for (let i = 0; i < frames; i++) {
      const outputIndex = blockStart + i - discard
      if (outputIndex < 0 || outputIndex >= buffer.length) continue
      for (let channel = 0; channel < channels; channel++) {
        targets[channel][outputIndex] = blockOutput[channel][i]
      }
    }
  }

  return output
}
