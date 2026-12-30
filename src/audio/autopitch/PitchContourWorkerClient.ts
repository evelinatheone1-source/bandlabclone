import type { PitchAnalysisOptions, PitchContour } from "./PitchContourAnalyzer"

let nextRequestId = 1

/**
 * Runs selected-take pitch analysis in a module Worker to keep long recordings
 * from blocking the Studio UI. Audio PCM is transferred, not copied.
 */
export function analyzeAudioBufferOffThread(
  input: AudioBuffer,
  scalePitchClasses: number[],
  options: PitchAnalysisOptions = {},
): Promise<PitchContour> {
  if (!(input instanceof AudioBuffer) || input.length === 0) {
    return Promise.reject(new Error("Pitch analysis requires a non-empty AudioBuffer."))
  }
  if (input.numberOfChannels < 1 || input.numberOfChannels > 2) {
    return Promise.reject(new Error("Pitch analysis supports mono and stereo audio only."))
  }
  if (typeof Worker === "undefined") {
    return Promise.reject(new Error("Web Workers are unavailable; offline analysis cannot run without blocking the Studio."))
  }

  const mono = new Float32Array(input.length)
  const left = input.getChannelData(0)
  const right = input.numberOfChannels > 1 ? input.getChannelData(1) : null
  for (let i = 0; i < input.length; i++) mono[i] = right ? (left[i] + right[i]) * 0.5 : left[i]

  const id = nextRequestId++
  return new Promise<PitchContour>((resolve, reject) => {
    let worker: Worker
    try {
      worker = new Worker(new URL("./PitchContourWorker.ts", import.meta.url), {
        type: "module",
        name: "souflee-pitch-analysis",
      })
    } catch (error) {
      reject(error instanceof Error ? error : new Error("Could not start the pitch analysis worker."))
      return
    }

    const cleanup = () => {
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
    }
    worker.onmessage = (event: MessageEvent<{ id: number; contour?: PitchContour; error?: string }>) => {
      if (event.data?.id !== id) return
      cleanup()
      if (event.data.error) reject(new Error(event.data.error))
      else if (event.data.contour) resolve(event.data.contour)
      else reject(new Error("Pitch analysis worker returned an empty result."))
    }
    worker.onerror = (event) => {
      cleanup()
      reject(new Error(event.message || "Pitch analysis worker crashed."))
    }
    worker.postMessage(
      { id, mono, sampleRate: input.sampleRate, scalePitchClasses, options },
      [mono.buffer],
    )
  })
}
