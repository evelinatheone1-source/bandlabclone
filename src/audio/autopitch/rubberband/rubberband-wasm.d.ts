declare module "*/rubberband.js" {
  export interface RubberBandEmscriptenModule {
    _rb_create(sampleRate: number, channels: number): number
    _rb_get_block_size(instance: number): number
    _rb_get_latency_frames(instance: number): number
    _rb_get_channels(instance: number): number
    _rb_set_pitch_scale(instance: number, ratio: number): void
    _rb_set_formant_preserved(instance: number, enabled: number): void
    _rb_reset(instance: number): void
    _rb_process(instance: number, inputPtr: number, outputPtr: number, frames: number): void
    _rb_destroy(instance: number): void
    _rb_get_last_error(): number
    _malloc(size: number): number
    _free(pointer: number): void
    HEAPF32: Float32Array
    HEAPU8: Uint8Array
  }

  export interface RubberBandModuleOptions {
    /** Pre-fetched rubberband.wasm bytes (avoids fetch inside the AudioWorklet). */
    wasmBinary?: ArrayBuffer
    locateFile?: (path: string, scriptDirectory: string) => string
    print?: (text: string) => void
    printErr?: (text: string) => void
  }

  const createRubberBandModule: (
    options?: RubberBandModuleOptions,
  ) => Promise<RubberBandEmscriptenModule>

  export default createRubberBandModule
}
