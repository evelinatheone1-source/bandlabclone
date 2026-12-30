# Airwindows realtime engine

Soufleè uses a pinned, MIT-only headless Airwindows WebAssembly build for realtime track playback.

## Architecture

- `public/wasm/airwindows-live.worklet.js` is the browser AudioWorklet processor.
- `src/audio/airwindows/AirwindowsLiveNode.ts` loads the processor once per AudioContext and exposes an insert node.
- `src/audio/airwindows/AirwindowsRenderClient.ts` remains the offline render path.
- `components/studio/studio.tsx` composes the Airwindows insert after AutoPitch in the track playback graph.
- `components/studio/studio-audio.ts` schedules the combined insert chain when the transport starts and routes live parameter/bypass changes to the active insert.
- Audio processing runs on the browser audio rendering thread. The UI thread sends only effect setup and parameter messages; PCM is not posted through React.

## Source and build

The runtime is built from the pinned upstream source revision:

- Repository: https://github.com/signalsandsorcery/airwindows-wasm-headless
- Revision: `fac6a155b9ee653e91aed2ffd5d1e3b1fd012c61`
- License: MIT; retain the upstream copyright and license notice.
- Build: `scripts/build-airwindows-wasm.sh`
- CI: `.github/workflows/build-airwindows-wasm.yml`

The upstream build script explicitly disables JUCE and VCV Rack targets and builds only its MIT headless DSP registry. The build workflow runs the upstream smoke test before copying the generated JavaScript and WASM into `public/wasm`.

## Current behavior and limitations

- Airwindows inserts are realtime for track playback and live microphone monitoring; audio is processed by AudioWorklet rather than offline Python.
- The selected track’s chain is applied after AutoPitch on the microphone monitor path. Bypass and parameter changes are forwarded live to both playback and monitor inserts.
- AutoPitch is placed before the Airwindows chain when both are enabled.
- Parameter and bypass changes are sent to an active playback insert immediately.
- Adding or removing an insert changes the saved project chain and takes effect when playback is restarted.
- The live microphone monitor is routed through Airwindows, but the AutoPitch recorder currently captures PCM before the Airwindows monitor insert. Therefore the user hears the wet Airwindows monitor while the saved take does not yet print those effects; use the offline Render Copy path to bake effects into a separate take.
- The first playback that needs Airwindows must load the pinned WASM module; a network connection is required until browser caching is available.
- One Emscripten module is shared by all Airwindows worklet nodes in an AudioWorkletGlobalScope; per-track plugin instances and their buffers are explicitly released when transport nodes stop.
- Real iPhone/iPad Safari listening, CPU, memory, and long-session tests are still required. Do not claim device validation until those tests are completed.
