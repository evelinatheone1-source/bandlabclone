/* Soufleè Airwindows offline DSP worker.
 * Loads the official PyDevices build of 528 Airwindows processors in Pyodide.
 * Audio remains local; no audio is uploaded.
 */
const PYODIDE_VERSION = "0.29.3";
const AIRWINDOWS_VERSION = "0.1.2";
let runtimePromise;

const PYTHON_RENDER = `
import json
from array import array
import audiocore
import audioairwindows
from js import pcm_data, render_config_json

render_config = json.loads(str(render_config_json))
values = pcm_data.to_py()
channels = int(render_config["channels"])
rate = int(render_config["sampleRate"])
frames = len(values) // channels
source_pcm = array("h", (max(-32768, min(32767, int(v))) for v in values))
current = audiocore.RawSample(source_pcm, sample_rate=rate, channel_count=channels)
nodes = []

for spec in render_config["effects"]:
    plugin_type = getattr(audioairwindows, spec["pluginId"], None)
    if plugin_type is None:
        raise ValueError("Airwindows plug-in is not present in this build: " + spec["pluginId"])
    params = {str(k): max(0.0, min(1.0, float(v))) for k, v in spec.get("parameters", {}).items()}
    node = plugin_type(sample_rate=rate, channel_count=channels, **params)
    node.play(current)
    nodes.append(node)
    current = node

output_pcm = array("h")
blocks = (frames + 255) // 256
for _ in range(blocks):
    _status, block = audiocore.get_buffer(current)
    chunk = array("h")
    chunk.frombytes(bytes(block))
    output_pcm.extend(chunk)

# Preserve exact input frame count even if the final audio-core block is padded.
del output_pcm[frames * channels:]
result_pcm = bytes(output_pcm)
`;

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const { loadPyodide } = await import(
        /* webpackIgnore: true */
        `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/pyodide.mjs`
      );
      const pyodide = await loadPyodide({
        indexURL: `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`,
      });
      await pyodide.loadPackage("micropip");
      await pyodide.runPythonAsync(`
import micropip
await micropip.install("omnipython-airwindows==${AIRWINDOWS_VERSION}")
`);
      const version = pyodide.runPython("import audioairwindows; audioairwindows.__version__");
      if (version !== AIRWINDOWS_VERSION) {
        throw new Error("Unexpected Airwindows runtime version: " + version);
      }
      return pyodide;
    })().catch((error) => {
      runtimePromise = undefined;
      throw error;
    });
  }
  return runtimePromise;
}

self.onmessage = async (event) => {
  const message = event.data;
  if (!message || message.type !== "render") return;
  try {
    const pyodide = await getRuntime();
    const input = new Int16Array(message.pcm);
    pyodide.globals.set("pcm_data", input);
    pyodide.globals.set("render_config_json", JSON.stringify({
      channels: message.channels,
      sampleRate: message.sampleRate,
      effects: message.effects,
    }));
    await pyodide.runPythonAsync(PYTHON_RENDER);
    const outputProxy = pyodide.globals.get("result_pcm");
    const output = (() => { const bytes = outputProxy.toJs(); return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2).slice(); })();
    outputProxy.destroy();
    self.postMessage({
      type: "rendered",
      requestId: message.requestId,
      pcm: output.buffer,
      frames: output.length / message.channels,
      engine: "Airwindows " + AIRWINDOWS_VERSION,
    }, [output.buffer]);
  } catch (error) {
    self.postMessage({
      type: "error",
      requestId: message.requestId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
