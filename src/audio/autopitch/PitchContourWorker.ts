import { analyzeMonoAudio, type PitchAnalysisOptions, type PitchContour } from "./PitchContourAnalyzer"

interface AnalyzeRequest {
  id: number
  mono: Float32Array
  sampleRate: number
  scalePitchClasses: number[]
  options: PitchAnalysisOptions
}

interface AnalyzeResponse {
  id: number
  contour?: PitchContour
  error?: string
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<AnalyzeRequest>) => void) | null
  postMessage: (message: AnalyzeResponse) => void
}

workerScope.onmessage = (event) => {
  const request = event.data
  if (!request || !Number.isInteger(request.id)) return
  try {
    const contour = analyzeMonoAudio(
      request.mono,
      request.sampleRate,
      request.scalePitchClasses,
      request.options,
    )
    workerScope.postMessage({ id: request.id, contour })
  } catch (error) {
    workerScope.postMessage({
      id: request.id,
      error: error instanceof Error ? error.message : "Pitch analysis worker failed.",
    })
  }
}
