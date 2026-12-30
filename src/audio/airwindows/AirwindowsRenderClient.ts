import type { AirwindowsPluginDefinition } from "./catalog";

export interface AirwindowsInsert {
  id: string;
  pluginId: string;
  enabled: boolean;
  parameters: Record<string, number>;
}

export interface AirwindowsRenderResult {
  buffer: AudioBuffer;
  engine: string;
}

type WorkerResponse =
  | { type: "rendered"; requestId: number; pcm: ArrayBuffer; frames: number; engine: string }
  | { type: "error"; requestId: number; message: string };

let worker: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<number, {
  resolve: (value: WorkerResponse) => void;
  reject: (error: Error) => void;
}>();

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

function toInterleavedInt16(buffer: AudioBuffer): Int16Array {
  const channels = Math.min(2, buffer.numberOfChannels);
  const result = new Int16Array(buffer.length * channels);
  const left = buffer.getChannelData(0);
  const right = channels === 2 ? buffer.getChannelData(1) : left;
  for (let frame = 0; frame < buffer.length; frame++) {
    result[frame * channels] = Math.max(-32768, Math.min(32767, Math.round(left[frame] * 32767)));
    if (channels === 2) {
      result[frame * channels + 1] = Math.max(-32768, Math.min(32767, Math.round(right[frame] * 32767)));
    }
  }
  return result;
}

/** Render a separate copy through the official Airwindows nodes. The input is never mutated. */
export async function renderAirwindowsChain(
  source: AudioBuffer,
  chain: readonly AirwindowsInsert[],
): Promise<AirwindowsRenderResult> {
  const active = chain.filter((insert) => insert.enabled);
  if (active.length === 0) return { buffer: source, engine: "Bypassed" };
  const pcm = toInterleavedInt16(source);
  const channels = Math.min(2, source.numberOfChannels);
  const requestId = nextRequestId++;
  const responsePromise = new Promise<WorkerResponse>((resolve, reject) => {
    pending.set(requestId, { resolve, reject });
  });
  getWorker().postMessage({
    type: "render",
    requestId,
    pcm: pcm.buffer,
    channels,
    sampleRate: source.sampleRate,
    effects: active.map((effect) => ({
      pluginId: effect.pluginId,
      parameters: effect.parameters,
    })),
  }, [pcm.buffer]);

  const response = await responsePromise;
  if (response.type !== "rendered") throw new Error("Airwindows returned an invalid response.");
  const output = new Int16Array(response.pcm);
  if (output.length !== source.length * channels) {
    throw new Error("Airwindows returned an unexpected number of samples.");
  }
  const context = new OfflineAudioContext(channels, source.length, source.sampleRate);
  const rendered = context.createBuffer(channels, source.length, source.sampleRate);
  for (let channel = 0; channel < channels; channel++) {
    const data = rendered.getChannelData(channel);
    for (let frame = 0; frame < source.length; frame++) {
      data[frame] = output[frame * channels + channel] / 32768;
    }
  }
  return { buffer: rendered, engine: response.engine };
}

export function createAirwindowsInsert(definition: AirwindowsPluginDefinition): AirwindowsInsert {
  return {
    id: `aw-${definition.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    pluginId: definition.id,
    enabled: true,
    parameters: Object.fromEntries(definition.parameters.map((parameter) => [parameter.id, parameter.default])),
  };
}
