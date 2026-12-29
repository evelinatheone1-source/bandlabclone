/**
 * Experimental Signalsmith Stretch adapter.
 *
 * This is a second pitch-shifter candidate, not the production default.
 * It wraps the official Signalsmith Web Audio WASM/AudioWorklet release.
 * Keep it isolated until iOS Safari latency and listening tests are complete.
 */

export interface SignalsmithSchedule {
  active?: boolean
  output?: number
  semitones?: number
  tonalityHz?: number
  formantSemitones?: number
  formantCompensation?: boolean
  /** 0 asks Signalsmith to estimate the formant-analysis fundamental. */
  formantBaseHz?: number
}

export interface SignalsmithStretchNode extends AudioWorkletNode {
  start(when?: number | SignalsmithSchedule): Promise<unknown>
  stop(when?: number): Promise<unknown>
  schedule(change: SignalsmithSchedule): Promise<unknown>
  latency(): Promise<number>
  configure(options: {
    preset?: "default" | "cheaper"
    splitComputation?: boolean
    blockMs?: number
    intervalMs?: number
  }): Promise<unknown>
}

type SignalsmithFactory = (
  context: AudioContext,
  options?: AudioWorkletNodeOptions,
) => Promise<SignalsmithStretchNode>

export interface SignalsmithAdapterOptions {
  channels?: 1 | 2
  formantCompensation?: boolean
  /** Optional rough voice fundamental in Hz; 0 delegates estimation. */
  formantBaseHz?: number
  tonalityHz?: number
}

export class SignalsmithPitchShiftAdapter {
  readonly node: SignalsmithStretchNode
  readonly latencySeconds: number

  private readonly context: AudioContext
  private readonly options: Required<SignalsmithAdapterOptions>
  private disposed = false
  private lastScheduledSemitones = Number.NaN
  private pendingSemitones: number | null = null
  private scheduling = false
  private scheduleWaiters: Array<{ resolve: () => void; reject: (error: unknown) => void }> = []

  private constructor(
    context: AudioContext,
    node: SignalsmithStretchNode,
    latencySeconds: number,
    options: Required<SignalsmithAdapterOptions>,
  ) {
    this.context = context
    this.node = node
    this.latencySeconds = latencySeconds
    this.options = options
  }

  static async create(
    context: AudioContext,
    options: SignalsmithAdapterOptions = {},
  ): Promise<SignalsmithPitchShiftAdapter> {
    if (context.state === "closed") {
      throw new Error("Cannot create Signalsmith Stretch on a closed AudioContext")
    }

    const module = await import("./SignalsmithStretch.mjs")
    const factory = module.default as unknown as SignalsmithFactory
    const channels = options.channels === 2 ? 2 : 1
    const node = await factory(context, {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [channels],
      channelCount: channels,
      channelCountMode: "explicit",
      channelInterpretation: "speakers",
    })

    try {
      // Spread the FFT work more evenly across audio quanta. The upstream
      // implementation adds one interval of output latency for this mode.
      await node.configure({ splitComputation: true })
      const latencySeconds = await node.latency()
      if (!Number.isFinite(latencySeconds) || latencySeconds < 0) {
        throw new Error("Signalsmith Stretch returned an invalid latency")
      }

      const adapter = new SignalsmithPitchShiftAdapter(context, node, latencySeconds, {
        channels,
        formantCompensation: options.formantCompensation ?? true,
        formantBaseHz: options.formantBaseHz ?? 0,
        tonalityHz: options.tonalityHz ?? 8000,
      })
      await node.start()
      return adapter
    } catch (error) {
      try {
        await node.stop()
        node.disconnect()
      } catch {
        // Preserve the original initialization error.
      }
      throw error
    }
  }

  get input(): AudioNode {
    return this.node
  }

  get output(): AudioNode {
    return this.node
  }

  /**
   * Sets a continuous pitch offset in semitones. Call with targetMidi -
   * detectedMidi. The controller should smooth note decisions before calling.
   */
  setPitchSemitones(semitones: number): Promise<void> {
    if (this.disposed) return Promise.reject(new Error("Signalsmith adapter has been disposed"))
    if (!Number.isFinite(semitones)) return Promise.reject(new TypeError("Pitch offset must be finite"))

    // Coalesce detector updates while a worklet message is in flight. This
    // prevents a backlog if the UI/detector publishes faster than the node
    // acknowledges scheduled automation.
    this.pendingSemitones = Math.min(24, Math.max(-24, semitones))
    const promise = new Promise<void>((resolve, reject) => {
      this.scheduleWaiters.push({ resolve, reject })
    })
    void this.flushPitchQueue()
    return promise
  }

  private async flushPitchQueue(): Promise<void> {
    if (this.scheduling || this.disposed) return
    this.scheduling = true

    try {
      while (this.pendingSemitones !== null && !this.disposed) {
        const semitones = this.pendingSemitones
        this.pendingSemitones = null
        if (
          Number.isFinite(this.lastScheduledSemitones) &&
          Math.abs(semitones - this.lastScheduledSemitones) < 0.025
        ) {
          continue
        }

        const output = this.context.currentTime + this.latencySeconds
        await this.node.schedule({
          active: true,
          output,
          semitones,
          tonalityHz: this.options.tonalityHz,
          formantCompensation: this.options.formantCompensation,
          formantBaseHz: this.options.formantBaseHz,
        })
        this.lastScheduledSemitones = semitones
      }

      const waiters = this.scheduleWaiters.splice(0)
      waiters.forEach(({ resolve }) => resolve())
    } catch (error) {
      this.pendingSemitones = null
      const waiters = this.scheduleWaiters.splice(0)
      waiters.forEach(({ reject }) => reject(error))
    } finally {
      this.scheduling = false
      // A new request may have arrived between the final loop check and the
      // finally block. Drain it without creating a parallel scheduler.
      if (this.pendingSemitones !== null && !this.disposed) {
        void this.flushPitchQueue()
      }
    }
  }

  async resetPitch(): Promise<void> {
    await this.setPitchSemitones(0)
  }

  async dispose(): Promise<void> {
    if (this.disposed) return
    this.disposed = true
    this.pendingSemitones = null
    const waiters = this.scheduleWaiters.splice(0)
    waiters.forEach(({ reject }) => reject(new Error("Signalsmith adapter was disposed")))
    try {
      await this.node.stop()
    } finally {
      this.node.disconnect()
    }
  }
}
