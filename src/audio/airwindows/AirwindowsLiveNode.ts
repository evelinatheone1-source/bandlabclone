import type { AirwindowsInsert } from "./AirwindowsRenderClient";

const PROCESSOR_NAME = "souflee-airwindows";
const loadedContexts = new WeakMap<AudioContext, Promise<void>>();
async function ensureWorklet(context: AudioContext): Promise<void> {
  let loaded = loadedContexts.get(context);
  if (!loaded) {
    loaded = context.audioWorklet.addModule("/wasm/airwindows-live.worklet.js").catch((error) => {
      loadedContexts.delete(context); throw error;
    });
    loadedContexts.set(context, loaded);
  }
  await loaded;
}

export interface AirwindowsLiveInsert {
  input: AudioWorkletNode;
  output: AudioWorkletNode;
  latencyFrames: number;
  unavailableEffects: string[];
  startRecording: () => void;
  stopRecording: () => Promise<Float32Array>;
  setEffectEnabled: (effectId: string, enabled: boolean) => void;
  setEffectParameter: (effectId: string, name: string, value: number) => void;
  dispose: () => void;
}

export async function createAirwindowsLiveInsert(
  context: AudioContext, chain: readonly AirwindowsInsert[],
): Promise<AirwindowsLiveInsert | null> {
  if (!chain.some((effect) => effect.enabled)) return null;
  await ensureWorklet(context);
  const node = new AudioWorkletNode(context, PROCESSOR_NAME, {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2,
    channelCountMode: "explicit", channelInterpretation: "speakers",
    processorOptions: { effects: chain },
  });
  let disposed = false, recording = false;
  let chunks: Float32Array[] = [];
  let flushResolver: ((pcm: Float32Array) => void) | null = null;
  let flushTimer: number | null = null;
  let unavailableEffects: string[] = [];

  const finishRecording = () => {
    if (flushTimer !== null) window.clearTimeout(flushTimer);
    flushTimer = null;
    const saved = chunks; chunks = []; recording = false;
    const total = saved.reduce((sum, chunk) => sum + chunk.length, 0);
    const pcm = new Float32Array(total);
    let offset = 0;
    for (const chunk of saved) { pcm.set(chunk, offset); offset += chunk.length; }
    const resolve = flushResolver; flushResolver = null; resolve?.(pcm);
  };
  const onMessage = (event: MessageEvent) => {
    const message = event.data;
    if (message?.type === "record-chunk" && recording && message.pcm instanceof Float32Array) chunks.push(message.pcm);
    if (message?.type === "record-flushed" && recording) finishRecording();
    if (message?.type === "disposed") {
      node.port.removeEventListener("message", onMessage);
      try { node.port.close(); } catch { /* already closed */ }
    }
  };
  node.port.addEventListener("message", onMessage);
  node.port.start();

  const ready = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => { node.port.removeEventListener("message", onReady); reject(new Error("Airwindows initialization timed out.")); }, 15000);
    const onReady = (event: MessageEvent) => {
      if (event.data?.type === "ready") {
        window.clearTimeout(timeout);
        unavailableEffects = Array.isArray(event.data.unavailable) ? event.data.unavailable : [];
        node.port.removeEventListener("message", onReady); resolve();
      } else if (event.data?.type === "error") {
        window.clearTimeout(timeout); node.port.removeEventListener("message", onReady);
        reject(new Error(event.data.message || "Airwindows realtime engine failed."));
      }
    };
    node.port.addEventListener("message", onReady);
  });
  try { await ready; } catch (error) {
    node.port.removeEventListener("message", onMessage); node.disconnect(); node.port.close(); throw error;
  }

  return {
    input: node, output: node, latencyFrames: 0, unavailableEffects,
    startRecording: () => {
      if (disposed || recording) return;
      chunks = []; recording = true; node.port.postMessage({ type: "record-start" });
    },
    stopRecording: () => {
      if (!recording) return Promise.resolve(new Float32Array(0));
      return new Promise<Float32Array>((resolve) => {
        flushResolver = resolve;
        flushTimer = window.setTimeout(finishRecording, 1800);
        node.port.postMessage({ type: "record-stop" });
      });
    },
    setEffectEnabled: (effectId, enabled) => {
      if (!disposed) node.port.postMessage({ type: "set-enabled", effectId, enabled });
    },
    setEffectParameter: (effectId, name, value) => {
      if (!disposed) node.port.postMessage({ type: "set-parameter", effectId, name, value });
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      if (recording) finishRecording();
      node.disconnect(); node.port.postMessage({ type: "dispose" });
      window.setTimeout(() => {
        node.port.removeEventListener("message", onMessage);
        try { node.port.close(); } catch { /* already closed */ }
      }, 1000);
    },
  };
}
