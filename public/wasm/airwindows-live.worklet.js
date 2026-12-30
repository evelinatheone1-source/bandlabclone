import createAirwindowsFx from "./airwindows_fx.mjs";

const PROCESSOR = "souflee-airwindows";
const BLOCK = 32;
const RECORD_CHUNK = 4096;
let sharedModulePromise = null;

function getModule() {
  if (!sharedModulePromise) sharedModulePromise = createAirwindowsFx({
    locateFile: (path) => new URL(path, import.meta.url).href,
  }).catch((error) => { sharedModulePromise = null; throw error; });
  return sharedModulePromise;
}
function normalizeName(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
}
function loadAlgorithm(module, handle, pluginId) {
  const bytes = new TextEncoder().encode(String(pluginId));
  const pointer = module._malloc(bytes.length);
  if (!pointer) throw new Error("Airwindows preset allocation failed.");
  try {
    module.HEAPU8.set(bytes, pointer);
    return module._wasm_fx_load_preset(handle, pointer, bytes.length) !== 0;
  } finally { module._free(pointer); }
}
function allocateBuffers(module) {
  const size = 128 * 4;
  const p = [module._malloc(size), module._malloc(size), module._malloc(size), module._malloc(size)];
  if (p.some((value) => !value)) {
    p.filter(Boolean).forEach((value) => module._free(value));
    throw new Error("Airwindows realtime buffer allocation failed.");
  }
  return { inL: p[0], inR: p[1], outL: p[2], outR: p[3] };
}
function parameterIndexes(module, handle) {
  const map = new Map();
  for (let i = 0; i < module._wasm_fx_param_count(handle); i++) {
    map.set(normalizeName(module.UTF8ToString(module._wasm_fx_param_name(handle, i))), i);
  }
  return map;
}

class SoufleeAirwindowsProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.config = Array.isArray(options.processorOptions?.effects) ? options.processorOptions.effects : [];
    this.module = null;
    this.slots = [];
    this.ready = false;
    this.failed = false;
    this.disposed = false;
    this.left = new Float32Array(128);
    this.right = new Float32Array(128);
    this.nextLeft = new Float32Array(128);
    this.nextRight = new Float32Array(128);
    this.recording = false;
    this.recordBuffer = new Float32Array(RECORD_CHUNK);
    this.recordFill = 0;
    this.port.onmessage = (event) => this.handleMessage(event.data);
    void this.initialize();
  }

  async initialize() {
    try {
      const module = await getModule();
      if (this.disposed) return;
      this.module = module;
      const registry = new Set();
      const algorithmCount = module._wasm_fx_algorithm_count();
      for (let i = 0; i < algorithmCount; i++) registry.add(module.UTF8ToString(module._wasm_fx_algorithm_name(i)));
      const unavailable = [];
      for (const effect of this.config) {
        if (!registry.has(effect.pluginId)) { unavailable.push(effect.pluginId); continue; }
        const handle = module._wasm_fx_create(globalThis.sampleRate || 48000);
        if (!handle) throw new Error("Could not create Airwindows DSP instance.");
        if (!loadAlgorithm(module, handle, effect.pluginId)) {
          module._wasm_fx_destroy(handle);
          unavailable.push(effect.pluginId);
          continue;
        }
        const slot = { id: effect.id, handle, enabled: effect.enabled !== false,
          indexes: parameterIndexes(module, handle), buffers: null };
        this.slots.push(slot);
        slot.buffers = allocateBuffers(module);
        this.setParameters(slot, effect.parameters);
      }
      if (this.disposed) { this.releaseSlots(); return; }
      this.ready = true;
      this.port.postMessage({ type: "ready", effects: this.slots.length, unavailable, algorithmCount });
    } catch (error) {
      this.releaseSlots();
      this.failed = true;
      this.port.postMessage({ type: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }

  setParameters(slot, parameters) {
    for (const [name, raw] of Object.entries(parameters || {})) {
      const index = slot.indexes.get(normalizeName(name));
      const value = Number(raw);
      if (index !== undefined && Number.isFinite(value)) this.module._wasm_fx_set_param(slot.handle, index, Math.max(0, Math.min(1, value)));
    }
  }
  releaseSlots() {
    if (this.module) for (const slot of this.slots) {
      this.module._wasm_fx_destroy(slot.handle);
      if (slot.buffers) {
        this.module._free(slot.buffers.inL); this.module._free(slot.buffers.inR);
        this.module._free(slot.buffers.outL); this.module._free(slot.buffers.outR);
      }
    }
    this.slots = [];
    this.ready = false;
  }
  postRecordChunk() {
    if (!this.recordFill) return;
    const chunk = this.recordBuffer.slice(0, this.recordFill);
    this.recordFill = 0;
    this.recordBuffer = new Float32Array(RECORD_CHUNK);
    this.port.postMessage({ type: "record-chunk", pcm: chunk }, [chunk.buffer]);
  }
  recordMono(source, frames) {
    if (!this.recording) return;
    for (let i = 0; i < frames; i++) {
      this.recordBuffer[this.recordFill++] = source[i];
      if (this.recordFill >= RECORD_CHUNK) this.postRecordChunk();
    }
  }
  stopRecording() {
    this.recording = false;
    this.postRecordChunk();
    this.port.postMessage({ type: "record-flushed" });
  }
  handleMessage(message) {
    if (!message) return;
    if (message.type === "dispose") {
      this.disposed = true; this.recording = false; this.releaseSlots();
      this.port.postMessage({ type: "disposed" }); return;
    }
    if (message.type === "record-start") {
      this.recordBuffer = new Float32Array(RECORD_CHUNK); this.recordFill = 0; this.recording = true; return;
    }
    if (message.type === "record-stop") { this.stopRecording(); return; }
    if (!this.ready) return;
    const slot = this.slots.find((item) => item.id === message.effectId);
    if (!slot) return;
    if (message.type === "set-enabled") slot.enabled = Boolean(message.enabled);
    if (message.type === "set-parameter") {
      const index = slot.indexes.get(normalizeName(message.name));
      const value = Number(message.value);
      if (index !== undefined && Number.isFinite(value)) this.module._wasm_fx_set_param(slot.handle, index, Math.max(0, Math.min(1, value)));
    }
  }

  process(inputs, outputs) {
    const input = inputs[0], output = outputs[0];
    if (!output || !output.length) return true;
    const frames = output[0].length;
    const inputLeft = input?.[0], inputRight = input?.[1] || inputLeft;
    if (!inputLeft) { for (const channel of output) channel.fill(0); return true; }
    if (!this.ready || this.failed || !this.slots.length) {
      for (let c = 0; c < output.length; c++) {
        const source = c === 1 ? inputRight : inputLeft;
        if (source) output[c].set(source); else output[c].fill(0);
      }
      // A saved project can contain effects absent from this pinned runtime.
      // The bypassed chain must still capture its pass-through signal, not an empty take.
      if (this.ready && !this.failed && this.slots.length === 0) this.recordMono(inputLeft, frames);
      return true;
    }
    if (frames > this.left.length) {
      this.left = new Float32Array(frames); this.right = new Float32Array(frames);
      this.nextLeft = new Float32Array(frames); this.nextRight = new Float32Array(frames);
    }
    this.left.set(inputLeft.subarray(0, frames));
    this.right.set((inputRight || inputLeft).subarray(0, frames));
    let left = this.left, right = this.right, targetLeft = this.nextLeft, targetRight = this.nextRight;
    for (const slot of this.slots) {
      if (!slot.enabled) continue;
      const b = slot.buffers, il = b.inL >> 2, ir = b.inR >> 2, ol = b.outL >> 2, or = b.outR >> 2;
      for (let offset = 0; offset < frames; offset += BLOCK) {
        const count = Math.min(BLOCK, frames - offset);
        this.module.HEAPF32.set(left.subarray(offset, offset + count), il);
        this.module.HEAPF32.set(right.subarray(offset, offset + count), ir);
        this.module._wasm_fx_process_32(slot.handle, b.inL, b.inR, b.outL, b.outR, count);
        for (let i = 0; i < count; i++) {
          targetLeft[offset + i] = this.module.HEAPF32[ol + i];
          targetRight[offset + i] = this.module.HEAPF32[or + i];
        }
      }
      const oldLeft = left, oldRight = right;
      left = targetLeft; right = targetRight; targetLeft = oldLeft; targetRight = oldRight;
    }
    output[0].set(left);
    if (output.length > 1) output[1].set(right);
    this.recordMono(left, frames);
    return true;
  }
}
registerProcessor(PROCESSOR, SoufleeAirwindowsProcessor);
