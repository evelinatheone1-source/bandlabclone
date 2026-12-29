/**
 * Re-renders an existing vocal AudioBuffer through the same AutoPitch
 * AudioWorklet used by the live input and track insert paths.
 *
 * Processing stays in the browser. The original AudioBuffer is never mutated.
 */
import { AutoPitchNode } from "../AutoPitchNode"
import type { AutoPitchProcessorSettings } from "../types"
import type { PitchCorrectionTrack } from "../PitchContourAnalyzer"

export interface OfflineAutoPitchResult {
  /** Corrected audio, latency-compensated and exactly the input duration. */
  buffer: AudioBuffer
  /** Rubber Band's measured processing latency, before compensation. */
  latencyFrames: number
}

const MAX_CHANNELS = 2
const MIN_TAIL_SECONDS = 0.25

/**
 * Applies the current AutoPitch worklet to a complete recorded/imported take.
 * This reuses the production detector + correction + Rubber Band signal path;
 * it is an offline render, not a neural note-analysis pass.
 */
export async function renderAutoPitchOffline(
  input: AudioBuffer,
  settings: AutoPitchProcessorSettings,
  analysisTrack?: PitchCorrectionTrack,
): Promise<OfflineAutoPitchResult> {
  if (typeof window === "undefined" || typeof OfflineAudioContext === "undefined") {
    throw new Error("Offline AutoPitch requires browser OfflineAudioContext support.")
  }
  if (!(input instanceof AudioBuffer) || input.length === 0) {
    throw new Error("Offline AutoPitch received an empty or invalid AudioBuffer.")
  }
  if (input.numberOfChannels < 1 || input.numberOfChannels > MAX_CHANNELS) {
    throw new Error("Offline AutoPitch supports mono and stereo audio only.")
  }
  if (!Number.isFinite(input.sampleRate) || input.sampleRate < 8000) {
    throw new Error("Offline AutoPitch received an unsupported sample rate.")
  }

  // Reserve a silent tail so the shifter can emit delayed output.
  const tailFrames = Math.ceil(input.sampleRate * MIN_TAIL_SECONDS)
  const context = new OfflineAudioContext(
    input.numberOfChannels,
    input.length + tailFrames,
    input.sampleRate,
  )
  const renderSettings: AutoPitchProcessorSettings = {
    ...settings,
    powered: true,
    bypass: false,
  }

  const node = await AutoPitchNode.create({
    context,
    channels: input.numberOfChannels as 1 | 2,
    mode: "insert",
    settings: renderSettings,
    deferReady: true,
  })

  try {
    if (analysisTrack) {
      node.setAnalysisTrack(
        analysisTrack.targetMidi,
        analysisTrack.frameHopFrames,
        analysisTrack.frameOffsetFrames,
      )
    }
    const source = context.createBufferSource()
    source.buffer = input
    source.connect(node.input)

    // Keep a real silent source connected after the take so the worklet keeps
    // receiving zeroed input frames and Rubber Band can flush its delayed tail.
    const tailSource = context.createBufferSource()
    tailSource.buffer = context.createBuffer(input.numberOfChannels, tailFrames, input.sampleRate)
    tailSource.connect(node.input)

    node.output.connect(context.destination)
    source.start(0)
    tailSource.start(input.duration)

    // The worklet's init message is serviced by the offline render thread.
    // Start rendering before awaiting the ready handshake to avoid deadlock.
    const renderPromise = context.startRendering()
    await Promise.race([
      node.waitUntilReady(),
      renderPromise.then(() => {
        if (!node.ready) {
          throw new Error("Offline render ended before the AutoPitch worklet initialized.")
        }
      }),
    ])
    const rendered = await renderPromise
    const latencyFrames = Math.max(0, Math.min(node.latencyFrames, rendered.length - 1))
    const output = context.createBuffer(input.numberOfChannels, input.length, input.sampleRate)

    for (let channel = 0; channel < input.numberOfChannels; channel += 1) {
      const renderedChannel = rendered.getChannelData(channel)
      const outputChannel = output.getChannelData(channel)
      const available = Math.min(input.length, renderedChannel.length - latencyFrames)
      outputChannel.set(renderedChannel.subarray(latencyFrames, latencyFrames + available))
    }

    return { buffer: output, latencyFrames }
  } finally {
    node.dispose()
  }
}
