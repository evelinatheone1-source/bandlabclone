/* Offline Airwindows rendering uses the same pinned local WASM engine as realtime. */
import createAirwindowsFx from "./airwindows_fx.mjs";

const BLOCK = 32;
let modulePromise = null;
let queue = Promise.resolve();

function getModule() {
  if (!modulePromise) modulePromise = createAirwindowsFx({
    locateFile: (path) => new URL(path, import.meta.url).href,
  }).catch((error) => { modulePromise = null; throw error; });
  return modulePromise;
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
function applyParameters(module, handle, parameters) {
  const indexes = new Map();
  for (let index = 0; index < module._wasm_fx_param_count(handle); index++) {
    indexes.set(normalizeName(module.UTF8ToString(module._wasm_fx_param_name(handle, index))), index);
  }
  for (const [name, raw] of Object.entries(parameters || {})) {
    const index = indexes.get(normalizeName(name));
    const value = Number(raw);
    if (index !== undefined && Number.isFinite(value)) module._wasm_fx_set_param(handle, index, Math.max(0, Math.min(1, value)));
  }
}
function allocateBuffers(module) {
  const size = BLOCK * 4;
  const p = [module._malloc(size), module._malloc(size), module._malloc(size), module._malloc(size)];
  if (p.some((value) => !value)) {
    p.filter(Boolean).forEach((value) => module._free(value));
    throw new Error("Airwindows audio buffer allocation failed.");
  }
  return { inL: p[0], inR: p[1], outL: p[2], outR: p[3] };
}
function freeBuffers(module, b) {
  module._free(b.inL); module._free(b.inR); module._free(b.outL); module._free(b.outR);
}

async function render(message) {
  const channels = Number(message.channels);
  const sampleRate = Number(message.sampleRate);
  const source = new Float32Array(message.pcm);
  if ((channels !== 1 && channels !== 2) || !Number.isFinite(sampleRate) || sampleRate < 8000 ||
      !source.length || source.length % channels) throw new Error("Invalid Airwindows PCM format.");
  const module = await getModule();
  const frames = source.length / channels;
  const registry = new Set();
  const algorithmCount = module._wasm_fx_algorithm_count();
  for (let i = 0; i < algorithmCount; i++) registry.add(module.UTF8ToString(module._wasm_fx_algorithm_name(i)));

  let current = source;
  const handles = [];
  const allocations = [];
  try {
    for (const effect of message.effects || []) {
      if (!registry.has(effect.pluginId)) throw new Error("This WASM build does not include " + effect.pluginId + ".");
      const handle = module._wasm_fx_create(sampleRate);
      if (!handle) throw new Error("Could not create Airwindows effect " + effect.pluginId + ".");
      handles.push(handle);
      if (!loadAlgorithm(module, handle, effect.pluginId)) throw new Error("Could not load Airwindows effect " + effect.pluginId + ".");
      applyParameters(module, handle, effect.parameters);
      const buffers = allocateBuffers(module);
      allocations.push(buffers);
      const next = new Float32Array(current.length);
      for (let offset = 0; offset < frames; offset += BLOCK) {
        const count = Math.min(BLOCK, frames - offset);
        const il = buffers.inL >> 2, ir = buffers.inR >> 2, ol = buffers.outL >> 2, or = buffers.outR >> 2;
        const heap = module.HEAPF32;
        for (let i = 0; i < count; i++) {
          const sourceIndex = (offset + i) * channels;
          const left = current[sourceIndex];
          heap[il + i] = left;
          heap[ir + i] = channels === 2 ? current[sourceIndex + 1] : left;
        }
        module._wasm_fx_process_32(handle, buffers.inL, buffers.inR, buffers.outL, buffers.outR, count);
        const outputHeap = module.HEAPF32;
        for (let i = 0; i < count; i++) {
          const outputIndex = (offset + i) * channels;
          next[outputIndex] = outputHeap[ol + i];
          if (channels === 2) next[outputIndex + 1] = outputHeap[or + i];
        }
      }
      current = next;
    }
  } finally {
    allocations.forEach((buffers) => freeBuffers(module, buffers));
    handles.forEach((handle) => module._wasm_fx_destroy(handle));
  }
  return { pcm: current.buffer, frames, engine: "Airwindows Headless WASM (" + algorithmCount + " processors)" };
}

async function handle(message) {
  if (!message || message.type !== "render") return;
  try {
    const result = await render(message);
    self.postMessage({ type: "rendered", requestId: message.requestId, pcm: result.pcm,
      frames: result.frames, engine: result.engine }, [result.pcm]);
  } catch (error) {
    self.postMessage({ type: "error", requestId: message.requestId,
      message: error instanceof Error ? error.message : String(error) });
  }
}
self.onmessage = (event) => {
  queue = queue.then(() => handle(event.data), () => handle(event.data));
};
