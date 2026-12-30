# Airwindows DSP engine

Soufleè uses one pinned, MIT-only headless Airwindows WebAssembly runtime for realtime track playback, live microphone monitoring, processed vocal capture, and offline render copies.

## Architecture

- `public/wasm/airwindows-live.worklet.js` runs realtime track inserts and mic monitoring on the browser audio thread.
- `src/audio/airwindows/AirwindowsLiveNode.ts` loads that processor once per AudioContext and exposes controls plus post-effect recording.
- `src/audio/airwindows/AirwindowsRenderClient.ts` and `public/wasm/airwindows-render.worker.js` render non-destructive copies with the same WASM code and float32 PCM.
- `components/studio/studio.tsx` composes Airwindows after AutoPitch.
- `components/studio/studio-audio.ts` schedules the chain and forwards active playback changes.
- `src/audio/airwindows/catalog.ts` is the descriptive catalogue; the exact runnable algorithm list comes from the compiled WASM registry in `public/wasm/airwindows-build-info.json`.

## Source and build

- Source: https://github.com/signalsandsorcery/airwindows-wasm-headless
- Pinned revision: `fac6a155b9ee653e91aed2ffd5d1e3b1fd012c61`
- License: MIT; notices are retained in `docs/licenses/`.
- Build: `scripts/build-airwindows-wasm.sh`
- Registry generation: `scripts/write-airwindows-runtime-info.mjs`
- CI: `.github/workflows/build-airwindows-wasm.yml`

The build runs the upstream WASM smoke test, then writes the actual algorithm names from the binary. JUCE and VCV Rack targets are not part of this headless build.

## Behavior

- Track playback and live mic monitoring use AudioWorklet; AutoPitch runs before Airwindows when both are enabled.
- The UI filters the catalogue against the compiled runtime registry, avoiding false claims that every catalogue item is present in the WASM binary.
- Parameter lookup normalizes case and punctuation, so identifiers such as `dry_wet` match runtime labels such as `Dry/Wet`.
- Bypass and parameter changes reach active playback and mic-monitor instances. Adding/removing effects applies at the next playback start or after the current vocal recording.
- When Airwindows is active on the selected mic chain, the saved mono take is captured from the Airwindows output. Without an active Airwindows effect, the existing AutoPitch recorder is used.
- Offline Render Copy uses the same WASM DSP and float32 samples; the source region is preserved and no Python wheel install or separate DSP implementation is required.

## Validation still required

CI validates the WASM ABI, TypeScript, regression tests, and production compilation when those workflows are allowed to run. Real iPhone/iPad Safari listening tests are still required for latency, CPU/memory use, recording alignment, and subjective sound quality.
