/**
 * Rubber Band -> JavaScript adapter.
 *
 * Wraps the Emscripten build of RubberBand::RubberBandLiveShifter (see
 * rubberband-bridge.cpp) and owns the WebAssembly heap buffers so the audio
 * thread never allocates while processing.
 *
 * Rubber Band Library is Copyright 2007-2024 Particular Programs Ltd.,
 * licensed under GNU GPL v2 or a commercial licence.
 * See public/wasm/RUBBERBAND-LICENSE.txt.
 */

export interface RubberBandWasm {
  _rb_create(sampleRate: number, channels: number): number
  _rb_set_pitch_scale(instance: number, ratio: number): void
  _rb_set_formant_preserved(instance: number, enabled: number): void
  _rb_reset(instance: number): void
  _rb_process(instance: number, inputPtr: number, outputPtr: number, frames: number): void
  _rb_destroy(instance: number): void
  _rb_get_block_size(instance: number): number
  _rb_get_latency_frames(instance: number): number
  _rb_get_last_error(): number

  HEAPF32: Float32Array
  HEAPU8: Uint8Array
  _malloc(size: number): number
  _free(pointer: number): void
}

const MIN_PITCH_RATIO = 0.5
const MAX_PITCH_RATIO = 2.0
/** Largest block handed to rb_process in one call (worklets use 128). */
const MAX_PROCESS_FRAMES = 4096

function readCString(wasm: RubberBandWasm, pointer: number): string {
  if (!pointer) return ""
  const heap = wasm.HEAPU8
  let end = pointer
  while (end < heap.length && heap[end] !== 0) end++
  let text = ""
  for (let i = pointer; i < end; i++) text += String.fromCharCode(heap[i])
  return text
}

export class RubberBandAdapter {
  private wasm: RubberBandWasm
  private instance: number
  private readonly channelCount: number
  private readonly capacityFrames = MAX_PROCESS_FRAMES
  private inputPtr = 0
  private outputPtr = 0

  constructor(wasm: RubberBandWasm, sampleRate: number, channels: number) {
    if (channels !== 1 && channels !== 2) {
      throw new Error(`Rubber Band: unsupported channel count ${channels}`)
    }
    this.wasm = wasm
    this.channelCount = channels
    this.instance = wasm._rb_create(sampleRate, channels)

    if (!this.instance) {
      const detail = readCString(wasm, wasm._rb_get_last_error())
      throw new Error(detail ? `Rubber Band initialization failed: ${detail}` : "Rubber Band initialization failed")
    }

    const bytes = this.capacityFrames * channels * Float32Array.BYTES_PER_ELEMENT
    this.inputPtr = wasm._malloc(bytes)
    this.outputPtr = wasm._malloc(bytes)
    if (!this.inputPtr || !this.outputPtr) {
      this.releasePointers()
      wasm._rb_destroy(this.instance)
      this.instance = 0
      throw new Error("Rubber Band initialization failed: could not allocate audio buffers")
    }
    // Touch the pages once so memory growth (if any) happens before playback.
    new Uint8Array(wasm.HEAPU8.buffer, this.inputPtr, bytes).fill(0)
    new Uint8Array(wasm.HEAPU8.buffer, this.outputPtr, bytes).fill(0)
  }

  get channels(): number {
    return this.channelCount
  }

  /** Frames consumed per shifter step (RubberBandLiveShifter::getBlockSize). */
  get blockSize(): number {
    return this.instance ? this.wasm._rb_get_block_size(this.instance) : 0
  }

  /** Frames of delay between input and pitch-shifted output. */
  get latencyFrames(): number {
    return this.instance ? this.wasm._rb_get_latency_frames(this.instance) : 0
  }

  setPitchRatio(ratio: number) {
    if (!this.instance || !Number.isFinite(ratio)) return
    const clamped = Math.min(MAX_PITCH_RATIO, Math.max(MIN_PITCH_RATIO, ratio))
    this.wasm._rb_set_pitch_scale(this.instance, clamped)
  }

  setFormantPreserved(enabled: boolean) {
    if (!this.instance) return
    this.wasm._rb_set_formant_preserved(this.instance, enabled ? 1 : 0)
  }

  reset() {
    if (!this.instance) return
    this.wasm._rb_reset(this.instance)
  }

  /**
   * Processes `frames` interleaved frames (`input` -> `output`). Both buffers
   * are interleaved with `channelCount` channels and must hold at least
   * `frames * channelCount` samples.
   */
  process(input: Float32Array, output: Float32Array, frames: number) {
    if (!this.instance || frames <= 0) return
    if (frames > this.capacityFrames) {
      throw new Error(`Rubber Band process block too large (${frames})`)
    }
    const sampleCount = frames * this.channelCount
    this.writeHeap(this.inputPtr, input, sampleCount)
    this.wasm._rb_process(this.instance, this.inputPtr, this.outputPtr, frames)
    this.readHeap(this.outputPtr, output, sampleCount)
  }

  dispose() {
    this.releasePointers()
    if (this.instance) {
      this.wasm._rb_destroy(this.instance)
      this.instance = 0
    }
  }

  private writeHeap(pointer: number, source: Float32Array, sampleCount: number) {
    // HEAPF32 is refreshed by Emscripten whenever memory grows.
    this.wasm.HEAPF32.set(source.subarray(0, sampleCount), pointer >> 2)
  }

  private readHeap(pointer: number, target: Float32Array, sampleCount: number) {
    const heap = this.wasm.HEAPF32
    const base = pointer >> 2
    target.set(heap.subarray(base, base + sampleCount), 0)
  }

  private releasePointers() {
    if (!this.wasm) return
    if (this.inputPtr) {
      this.wasm._free(this.inputPtr)
      this.inputPtr = 0
    }
    if (this.outputPtr) {
      this.wasm._free(this.outputPtr)
      this.outputPtr = 0
    }
  }
}
