import type { AirwindowsInsert } from "./AirwindowsRenderClient";

const PROCESSOR_NAME = "souflee-airwindows";
const loadedContexts = new WeakMap<AudioContext, Promise<void>>();

async function ensureWorklet(context: AudioContext): Promise<void> {
  let loaded = loadedContexts.get(context);
  if (!loaded) {
    loaded = context.audioWorklet.addModule("/wasm/airwindows-live.worklet.js").catch((error) => {
      loadedContexts.delete(context);
      throw error;
    });
    loadedContexts.set(context, loaded);
  }
  await loaded;
}

export interface AirwindowsLiveInsert {
  input: AudioWorkletNode;
  output: AudioWorkletNode;
  latencyFrames: number;
  setEffectEnabled: (effectId: string, enabled: boolean) => void;
  setEffectParameter: (effectId: string, name: string, value: number) => void;
  dispose: () => void;
}

export async function createAirwindowsLiveInsert(
  context: AudioContext,
  chain: readonly AirwindowsInsert[],
): Promise<AirwindowsLiveInsert | null> {
  if (!chain.some((effect) => effect.enabled)) return null;
  const effects = chain;
  await ensureWorklet(context);
  const node = new AudioWorkletNode(context, PROCESSOR_NAME, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [2],
    channelCount: 2,
    channelCountMode: "explicit",
    channelInterpretation: "speakers",
    processorOptions: { effects },
  });
  let disposed = false;
  const ready = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Airwindows realtime engine initialization timed out.")), 15000);
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "ready") {
        window.clearTimeout(timeout);
        node.port.removeEventListener("message", onMessage);
        resolve();
      } else if (event.data?.type === "error") {
        window.clearTimeout(timeout);
        node.port.removeEventListener("message", onMessage);
        reject(new Error(event.data.message || "Airwindows realtime engine failed."));
      }
    };
    node.port.addEventListener("message", onMessage);
    node.port.start();
  });
  try {
    await ready;
  } catch (error) {
    node.disconnect();
    node.port.close();
    throw error;
  }
  return {
    input: node,
    output: node,
    latencyFrames: 0,
    setEffectEnabled: (effectId, enabled) => node.port.postMessage({ type: "set-enabled", effectId, enabled }),
    setEffectParameter: (effectId, name, value) => node.port.postMessage({ type: "set-parameter", effectId, name, value }),
    dispose: () => {
      if (disposed) return;
      disposed = true;
      node.disconnect();
      const closePort = () => {
        node.port.removeEventListener("message", onDisposed);
        node.port.close();
      };
      const onDisposed = (event: MessageEvent) => {
        if (event.data?.type !== "disposed") return;
        window.clearTimeout(closeTimer);
        closePort();
      };
      const closeTimer = window.setTimeout(closePort, 1000);
      node.port.addEventListener("message", onDisposed);
      node.port.postMessage({ type: "dispose" });
    },
  };
}
