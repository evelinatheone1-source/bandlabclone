// Microphone capture for the studio: MediaRecorder for the take plus an AnalyserNode that feeds the
// live waveform while recording. Stopping is synchronous - the recorder and every mic track are
// released before the returned promise resolves, so the UI can freeze the moment the user taps stop.

/** Amplitude buckets per second kept in `levels` (the live waveform samples one bucket per frame). */
export const RECORDING_LEVEL_RATE = 40

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/mp4",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/aac",
]

function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return null
  for (const mime of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mime)) return mime
  }
  return null
}

export class VoiceRecorder {
  /** Raw RMS level per 1/40s bucket from the moment recording started. */
  levels: number[] = []
  /** Loudest bucket seen so far, used to auto-scale the live waveform like `computePeaks` does. */
  levelPeak = 0
  /** Seconds captured by the most recent take. */
  duration = 0

  private stream: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private chunks: Blob[] = []
  private source: MediaStreamAudioSourceNode | null = null
  private analyser: AnalyserNode | null = null
  private samples: Float32Array<ArrayBuffer> | null = null
  private frame = 0
  private startedAt = 0
  private token = 0

  isCapturing() {
    return this.recorder !== null
  }

  async start(context: AudioContext): Promise<void> {
    this.cancel()
    const token = ++this.token
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("This browser can't access the microphone.")
    }
    if (typeof MediaRecorder === "undefined") {
      throw new Error("This browser can't record audio.")
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    if (token !== this.token) {
      stream.getTracks().forEach((track) => track.stop())
      throw new Error("Recording was cancelled.")
    }

    this.stream = stream
    this.levels = []
    this.levelPeak = 0
    this.chunks = []
    this.duration = 0

    if (context.state === "suspended") void context.resume()
    const source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.25
    source.connect(analyser)
    this.source = source
    this.analyser = analyser
    this.samples = new Float32Array(new ArrayBuffer(analyser.fftSize * 4))
    this.startedAt = performance.now()
    this.pump()

    let recorder: MediaRecorder
    const mimeType = pickMimeType()
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 128000 } : undefined)
    } catch {
      try {
        recorder = new MediaRecorder(stream)
      } catch {
        this.teardown()
        this.stream = null
        stream.getTracks().forEach((track) => track.stop())
        throw new Error("This browser can't record audio.")
      }
    }
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) this.chunks.push(event.data)
    }
    this.recorder = recorder
    try {
      recorder.start(200)
    } catch {
      this.recorder = null
      this.teardown()
      this.stream = null
      stream.getTracks().forEach((track) => track.stop())
      throw new Error("This browser can't start recording.")
    }
  }

  /**
   * Stops the MediaRecorder and releases the microphone immediately; the take is resolved once the
   * recorder's final chunk has been delivered.
   */
  stop(): Promise<Blob> {
    this.stopPump()
    const recorder = this.recorder
    this.recorder = null
    const stream = this.stream
    this.stream = null
    this.duration = Math.max(0, (performance.now() - this.startedAt) / 1000)

    if (!recorder) {
      this.teardown()
      stream?.getTracks().forEach((track) => track.stop())
      return Promise.reject(new Error("No audio was captured."))
    }

    const mimeType = recorder.mimeType || "audio/webm"
    const result = new Promise<Blob>((resolve, reject) => {
      const finish = () => {
        this.teardown()
        const blob = new Blob(this.chunks, { type: mimeType })
        if (blob.size > 0) resolve(blob)
        else reject(new Error("No audio was captured. Check your microphone and try again."))
      }
      recorder.onstop = finish
      recorder.onerror = () => {
        this.teardown()
        reject(new Error("The recording could not be saved."))
      }
      if (recorder.state === "inactive") {
        finish()
        return
      }
      try {
        recorder.stop()
      } catch {
        finish()
      }
    })

    // Release the microphone in the same tap that stopped the recorder.
    stream?.getTracks().forEach((track) => track.stop())
    return result
  }

  /** Aborts an in-flight start or take and releases everything without producing audio. */
  cancel() {
    this.token += 1
    this.stopPump()
    const recorder = this.recorder
    this.recorder = null
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null
      recorder.ondataavailable = null
      try {
        recorder.stop()
      } catch {
        // already stopped
      }
    }
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = null
    this.teardown()
  }

  dispose() {
    this.cancel()
  }

  private teardown() {
    try {
      this.source?.disconnect()
    } catch {
      // already disconnected
    }
    try {
      this.analyser?.disconnect()
    } catch {
      // already disconnected
    }
    this.source = null
    this.analyser = null
    this.samples = null
  }

  private stopPump() {
    if (this.frame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  private pump = () => {
    const analyser = this.analyser
    const samples = this.samples
    if (!analyser || !samples || !this.stream) return
    const now = performance.now()
    analyser.getFloatTimeDomainData(samples)
    let sum = 0
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i]
    const rms = Math.sqrt(sum / samples.length)

    const index = Math.floor(((now - this.startedAt) / 1000) * RECORDING_LEVEL_RATE)
    if (index >= 0) {
      if (index < this.levels.length) {
        this.levels[index] = Math.max(this.levels[index], rms)
      } else {
        this.levels.push(rms)
      }
      if (rms > this.levelPeak) this.levelPeak = rms
    }
    this.frame = requestAnimationFrame(this.pump)
  }
}
