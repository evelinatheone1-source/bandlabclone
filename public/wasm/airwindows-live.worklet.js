import createAirwindowsFx from "./airwindows_fx.mjs";

const PROCESSOR_NAME = "souflee-airwindows";
let sharedModulePromise = null;

function getSharedModule() {
  if (!sharedModulePromise) {
    sharedModulePromise = createAirwindowsFx({ locateFile: (path) => new URL(path, import.meta.url).href }).catch((error) => {
      sharedModulePromise = null;
      throw error;
    });
  }
  return sharedModulePromise;
}

class SoufleeAirwindowsProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.config = Array.isArray(options.processorOptions?.effects)
      ? options.processorOptions.effects
      : [];
    this.module = null;
    this.slots = [];
    this.ready = false;
    this.failed = false;
    this.disposed = false;
    this.left = new Float32Array(128);
    this.right = new Float32Array(128);
    this.nextLeft = new Float32Array(128);
    this.nextRight = new Float32Array(128);
    this.port.onmessage = (event) => this.handleMessage(event.data);
    void this.initialize();
  }

  async initialize() {
    try {
      const module = await getSharedModule();
      if (this.disposed) return;
      this.module = module;
      const sampleRateHz = globalThis.sampleRate || 48000;
      const slots = [];
      for (const effect of this.config) {
        const handle = module._wasm_fx_create(sampleRateHz);
        if (!handle) throw new Error("Could not allocate Airwindows DSP instance.");
        const preset = JSON.stringify({
          algorithm: effect.pluginId,
          parameters: effect.parameters || {},
        });
        const bytes = new TextEncoder().encode(preset);
        const ptr = module._malloc(bytes.length);
        module.HEAPU8.set(bytes, ptr);
        const loaded = module._wasm_fx_load_preset(handle, ptr, bytes.length);
        module._free(ptr);
        if (!loaded) {
          module._wasm_fx_destroy(handle);
          throw new Error("Airwindows could not load " + effect.pluginId + ".");
        }
        const parameterIndices = new Map();
        const count = module._wasm_fx_param_count(handle);
        for (let index = 0; index < count; index++) {
          const name = module.UTF8ToString(module._wasm_fx_param_name(handle, index));
          parameterIndices.set(name.trim().toLowerCase(), index);
        }
        const frames = 128;
        slots.push({
          id: effect.id,
          handle,
          enabled: effect.enabled !== false,
          parameterIndices,
          inL: module._malloc(frames * 4),
          inR: module._malloc(frames * 4),
          outL: module._malloc(frames * 4),
          outR: module._malloc(frames * 4),
        });
        this.slots = slots;
      }
      this.slots = slots;
      if (this.disposed) { this.releaseSlots(); return; }
      this.ready = true;
      this.port.postMessage({ type: "ready", effects: slots.length });
    } catch (error) {
      this.releaseSlots();
      this.failed = true;
      this.port.postMessage({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  releaseSlots() {
    if (this.module) {
      for (const slot of this.slots) {
        this.module._wasm_fx_destroy(slot.handle);
        this.module._free(slot.inL);
        this.module._free(slot.inR);
        this.module._free(slot.outL);
        this.module._free(slot.outR);
      }
    }
    this.slots = [];
    this.ready = false;
  }

  handleMessage(message) {
    if (!message) return;
    if (message.type === "dispose") {
      this.disposed = true;
      this.releaseSlots();
      this.port.postMessage({ type: "disposed" });
      return;
    }
    if (!this.ready) return;
    if (message.type === "set-enabled") {
      const slot = this.slots.find((item) => item.id === message.effectId);
      if (slot) slot.enabled = Boolean(message.enabled);
    } else if (message.type === "set-parameter") {
      const slot = this.slots.find((item) => item.id === message.effectId);
      if (!slot) return;
      const index = slot.parameterIndices.get(String(message.name).trim().toLowerCase());
      if (index === undefined) return;
      this.module._wasm_fx_set_param(slot.handle, index, Math.max(0, Math.min(1, Number(message.value))));
    }
  }

  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!output || output.length === 0) return true;
    const frames = output[0].length;
    const inputLeft = input?.[0];
    const inputRight = input?.[1] || inputLeft;
    if (!inputLeft) {
      for (const channel of output) channel.fill(0);
      return true;
    }
    if (!this.ready || this.failed || this.slots.length === 0) {
      for (let channel = 0; channel < output.length; channel++) {
        const source = channel === 1 ? inputRight : inputLeft;
        if (source) output[channel].set(source);
        else output[channel].fill(0);
      }
      return true;
    }

    const module = this.module;
    if (frames > this.left.length) {
      this.left = new Float32Array(frames);
      this.right = new Float32Array(frames);
      this.nextLeft = new Float32Array(frames);
      this.nextRight = new Float32Array(frames);
    }
    this.left.set(inputLeft.subarray(0, frames));
    this.right.set((inputRight || inputLeft).subarray(0, frames));

    let currentLeft = this.left;
    let currentRight = this.right;
    let targetLeft = this.nextLeft;
    let targetRight = this.nextRight;

    for (const slot of this.slots) {
      if (!slot.enabled) continue;
      const inLIndex = slot.inL >> 2;
      const inRIndex = slot.inR >> 2;
      const outLIndex = slot.outL >> 2;
      const outRIndex = slot.outR >> 2;
      // The upstream ABI is explicitly process_32: process 128-frame Web Audio
      // quanta as four 32-frame blocks rather than passing an unsupported 128.
      for (let offset = 0; offset < frames; offset += 32) {
        const count = Math.min(32, frames - offset);
        module.HEAPF32.set(currentLeft.subarray(offset, offset + count), inLIndex);
        module.HEAPF32.set(currentRight.subarray(offset, offset + count), inRIndex);
        module._wasm_fx_process_32(slot.handle, slot.inL, slot.inR, slot.outL, slot.outR, count);
        for (let frame = 0; frame < count; frame++) {
          targetLeft[offset + frame] = module.HEAPF32[outLIndex + frame];
          targetRight[offset + frame] = module.HEAPF32[outRIndex + frame];
        }
      }
      const swapLeft = currentLeft;
      const swapRight = currentRight;
      currentLeft = targetLeft;
      currentRight = targetRight;
      targetLeft = swapLeft;
      targetRight = swapRight;
    }

    output[0].set(currentLeft);
    if (output.length > 1) output[1].set(currentRight);
    return true;
  }
}

registerProcessor(PROCESSOR_NAME, SoufleeAirwindowsProcessor);
