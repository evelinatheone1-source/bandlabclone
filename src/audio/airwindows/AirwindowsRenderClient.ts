import type { AirwindowsPluginDefinition } from "./catalog";

export interface AirwindowsInsert {
  id: string;
  pluginId: string;
  enabled: boolean;
  parameters: Record<string, number>;
}
export interface AirwindowsRenderResult { buffer: AudioBuffer; engine: string; }
type WorkerResponse =
  | { type: "rendered"; requestId: number; pcm: ArrayBuffer; frames: number; engine: string }
  | { type: "error"; requestId: number; message: string };

let worker: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<number, { resolve: (value: WorkerResponse) => void; reject: (error: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker("/wasm/airwindows-render.worker.js", { type: "module" });
  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const response = event.data;
    const request = pending.get(response.requestId);
    if (!request) return;
    pending.delete(response.requestId);
    if (response.type === "error") request.reject(new Error(response.message));
    else request.resolve(response);
  };
  worker.onerror = (event) => {
    const error = new Error(event.message || "Airwindows worker failed.");
    for (const request of pending.values()) request.reject(error);
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

function toInterleavedFloat32(buffer: AudioBuffer): Float32Array {
  const channels = Math.min(2, buffer.numberOfChannels);
  const pcm = new Float32Array(buffer.length * channels);
  const left = buffer.getChannelData(0);
  const right = channels === 2 ? buffer.getChannelData(1) : left;
  for (let frame = 0; frame < buffer.length; frame++) {
    pcm[frame * channels] = left[frame];
    if (channels === 2) pcm[frame * channels + 1] = right[frame];
  }
  return pcm;
}

/** Render a separate float-precision copy through the same local WASM DSP as realtime playback. */
export async function renderAirwindowsChain(
  source: AudioBuffer,
  chain: readonly AirwindowsInsert[],
): Promise<AirwindowsRenderResult> {
  const active = chain.filter((effect) => effect.enabled);
  if (!active.length) return { buffer: source, engine: "Bypassed" };
  const channels = Math.min(2, source.numberOfChannels);
  const pcm = toInterleavedFloat32(source);
  const requestId = nextRequestId++;
  const responsePromise = new Promise<WorkerResponse>((resolve, reject) => pending.set(requestId, { resolve, reject }));
  try {
    getWorker().postMessage({
      type: "render", requestId, pcm: pcm.buffer, channels, sampleRate: source.sampleRate,
      effects: active.map((effect) => ({ pluginId: effect.pluginId, parameters: effect.parameters })),
    }, [pcm.buffer]);
  } catch (error) {
    pending.delete(requestId);
    throw error;
  }
  const response = await responsePromise;
  if (response.type !== "rendered") throw new Error("Airwindows returned an invalid response.");
  const output = new Float32Array(response.pcm);
  if (output.length !== source.length * channels || response.frames !== source.length) {
    throw new Error("Airwindows returned an unexpected number of samples.");
  }
  const rendered = new AudioBuffer({ length: source.length, numberOfChannels: channels, sampleRate: source.sampleRate });
  for (let channel = 0; channel < channels; channel++) {
    const destination = rendered.getChannelData(channel);
    for (let frame = 0; frame < source.length; frame++) destination[frame] = output[frame * channels + channel];
  }
  return { buffer: rendered, engine: response.engine };
}

export function createAirwindowsInsert(definition: AirwindowsPluginDefinition): AirwindowsInsert {
  return {
    id: "aw-" + definition.id + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
    pluginId: definition.id,
    enabled: true,
    parameters: Object.fromEntries(definition.parameters.map((parameter) => [parameter.id, parameter.default])),
  };
}
