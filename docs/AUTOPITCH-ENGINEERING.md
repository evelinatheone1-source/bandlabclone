# AutoPitch engineering notes

## Current live signal path

`Microphone → AudioWorklet → Pitchy F0 estimate → scale target → smoothed cents correction → Rubber Band LiveShifter WASM → output`

The live path processes locally in the browser and does not upload microphone audio. Pitchy supplies a monophonic fundamental-frequency estimate; Rubber Band performs pitch shifting.

## Improvements in this revision

- A three-frame median filter rejects isolated pitch-estimation spikes before note tracking.
- Humanize now uses a deterministic soft-knee correction curve. It no longer injects random target detuning. Small deviations are left alone, while larger note-centre errors are corrected according to Amount and Humanize.
- Worklet status reports Pitchy confidence, and the AutoPitch panel displays it as a tracking meter.
- The production build regenerates `public/wasm/auto-pitch.worklet.js` from the TypeScript source before Next.js compiles the app, preventing source/bundle drift.

## Adaptive live correction update

The experimental `feat/souflee-vocal-engine-v2` branch adds
`AdaptivePitchController.ts` and routes the existing worklet correction
request through it.

- Uses the existing Pitchy clarity value as a confidence weight.
- Applies a smooth soft-knee curve rather than immediately correcting every
  detected deviation.
- Widens the natural/deadband region with Humanize; no random detuning is added.
- Bounds the requested shift to ±1200 cents.
- Leaves the existing Pitchy detector, Rubber Band shifter, AudioWorklet
  lifecycle, and saved settings format intact.

This is a controlled DSP experiment, not a new neural model. Pitchy clarity is
not a calibrated probability that the detected note is correct. The current
voicing gate also means low-confidence frames are rejected before correction.
The confidence weighting is therefore intentionally modest. It must be
validated with real vocal recordings and listening tests before merging.

## Experimental second shifter: Signalsmith Stretch

The branch vendors the official Signalsmith Stretch Web Audio release under
`src/audio/autopitch/signalsmith/`, including its upstream MIT license.

The release is already compiled to WASM and exposes an AudioWorklet-backed
Web Audio node. The adapter in
`src/audio/autopitch/signalsmith/SignalsmithPitchShiftAdapter.ts`:

- creates a mono or stereo node on an existing AudioContext;
- enables split computation to distribute DSP work more evenly;
- exposes the measured node latency;
- accepts pitch offsets in semitones and schedules them ahead by that latency;
- enables formant compensation by default, with optional fundamental-frequency
  guidance;
- bounds requested shifts to ±24 semitones and has explicit disposal.

This adapter is deliberately not wired into the current AutoPitch production
chain. The current chain's detector runs inside its existing worklet and
Rubber Band has its own latency/dry-alignment implementation. Switching the
shifter without reworking that graph would risk timing errors, dry/wet
misalignment, and broken recording. The adapter is an isolated candidate for
a controlled A/B harness, not a claim of improved sound quality.

Upstream release: https://github.com/Signalsmith-Audio/signalsmith-stretch
Upstream web API: https://github.com/Signalsmith-Audio/signalsmith-stretch/tree/main/web/release

## SwiftF0 neural detector integration decision

SwiftF0 0.3.0 is a promising F0 detector, but its browser build is not just a
small model file. The official browser recipe requires a custom ONNX Runtime
WebAssembly build, the matching ONNX model, runtime JS/WASM assets, and its
reference preprocessing. The model expects mono float32 audio at 16 kHz,
returns pitch and confidence at 16 ms frame spacing, and needs about 176 ms
lookahead for streaming.

Do not import the Python package into the browser, and do not assume a generic
ONNX Runtime CDN build is equivalent to the tested upstream browser bundle.
Before enabling SwiftF0 in the live mic path, build and pin the official web
artifacts, verify their licenses/checksums, add a resampler and bounded
lookahead queue, and benchmark memory/CPU/latency on iOS Safari. Until those
assets and device tests exist, Pitchy remains the live detector.

Upstream sources:
- https://github.com/lars76/swift-f0
- https://github.com/lars76/swift-f0-training
- https://arxiv.org/abs/2508.18440

## Current limitations that remain

- The live detector is still monophonic Pitchy; this change does not add
  accompaniment-robust neural F0 analysis.
- No Signalsmith Stretch, SwiftF0, CREPE, WORLD, DDSP, or ONNX model has been
  added. Their browser packaging, licensing, model availability, memory use,
  and iOS Safari behavior need separate verification first.
- The project still needs measured iPhone/iPad Safari latency, CPU and memory
  benchmarks, and listening tests against the same dry takes and commercial
  references.
- A successful typecheck/build does not prove transparent pitch shifting,
  stable note decisions, or professional sound quality.

## Why neural analysis should be a separate path first

A neural pitch model can help with difficult vocal material, especially when accompaniment leaks into a recording or when analysing an already-recorded mix. It should not be inserted blindly inside the real-time AudioWorklet: missed render deadlines cause audio dropouts, and iPhone Safari performance must be measured on actual devices.

Research candidates:

- **CREPE** is a convolutional neural-network pitch tracker for monophonic audio, with 16 kHz input in its original implementation. The commonly linked browser demo explicitly uses a model with less than 3% of the original parameters and warns that it may produce more octave errors; that demo is not a production model to copy.
  - Code: https://github.com/marl/crepe
  - Paper: https://arxiv.org/abs/1802.06182
- **RMVPE** is a neural singing-voice F0 estimator designed for polyphonic music. Its research paper reports robustness to accompaniment/noise, making it a better research candidate for analysing recorded vocals over a backing track than a monophonic tracker.
  - Paper: https://arxiv.org/abs/2306.15412
  - Research code: https://github.com/Dream-High/RMVPE

## Production architecture for an AI-assisted Studio Tune mode

1. Keep the live AudioWorklet path deterministic and low-latency. Do not run neural inference on the audio render thread.
2. Add a separate Worker-based analysis service for recorded takes. Load a versioned, quantized ONNX model on demand and run inference in batches without blocking playback or recording.
3. Return a time-aligned F0 curve with confidence/voicing values. Use it to propose note boundaries and pitch-centre corrections in an offline editor.
4. Let the user preview and accept proposed edits. Keep the original take untouched and support undo.
5. Keep Pitchy as the lightweight fallback when a neural model is not downloaded, unsupported, or too slow.
6. Enable a neural model on iPhone/iPad only after measuring download size, peak memory, CPU/GPU load, battery use, real-time factor, and pitch accuracy against ground-truth vocal annotations.

## Quality gates before a professional release

- Typecheck and production build pass.
- Test current iPhone Safari and iPad Safari with supported wired and Bluetooth input devices.
- Measure round-trip latency and CPU load at 44.1 kHz and 48 kHz.
- A/B against dry vocals and a reference pitch-correction plug-in using the same recordings.
- Test quiet singing, breathy notes, sustained vowels, slides, vibrato, register transitions, consonants, and backing-track bleed.
- Check octave errors, tuning stability, note-transition clicks, Dry/Wet phase alignment, and recorded-take latency compensation.

## Scope and limitation

This revision improves the existing live tracker and records a concrete integration plan for neural offline analysis. It does **not** claim that a neural model is already shipped or that this engine has beaten commercial pitch-correction tools. Those claims require an actual model, reproducible tests, device benchmarks, and listening tests.


## Offline render API

`renderAutoPitchOffline(inputBuffer, settings)` is available from
`src/audio/autopitch/offline/OfflineAutoPitchRenderer.ts`.

- Accepts mono or stereo `AudioBuffer` input and renders through the same
  AudioWorklet + Pitchy + Rubber Band chain as live AutoPitch.
- Uses `OfflineAudioContext`; no microphone permission is needed and the
  source buffer is never modified.
- Forces the processor on for the render while preserving the supplied
  key/scale, Amount, Speed, Humanize, formant and gain settings.
- Returns a new latency-compensated buffer with the same duration and sample
  rate, plus the measured latency for diagnostics.
- Defers the worklet-ready handshake until offline rendering starts, because
  an OfflineAudioContext does not service its audio thread before rendering.

This renderer is connected to the AutoPitch panel's **Render tuned copy**
action. The action creates a separate track in the current Studio session and
leaves the original region untouched. Like the existing in-memory imported
audio assets, the rendered buffer is not uploaded or persisted by this action;
reloading the project does not guarantee that this new audio remains available.

Before rendering, Studio analyses the take and creates a time-aligned target-MIDI
curve from stable note segments. The worklet uses that curve to choose the
intended scale note while Pitchy tracks instantaneous F0; gaps and unvoiced
segments remain uncorrected. If no stable notes are found, the renderer falls
back to its original live-style Pitchy target selection. Neural F0 inference,
progress/cancellation, and iOS Safari runtime validation remain separate tasks.


## Local audio asset persistence

Studio audio buffers are now persisted in the browser's IndexedDB database
`souflee-studio-audio`, namespaced by the authenticated user ID and buffer ID.

- Imported audio and completed microphone recordings are written as channel
  Float32 PCM with their original sample rate.
- Rendered AutoPitch copies are persisted before their new region is added.
- When a project opens, Studio finds buffer IDs referenced by its regions,
  restores missing PCM assets, rebuilds waveform peaks, and updates the
  timeline asset version.
- Audio remains on the current browser/device. This does not upload raw takes
  to Supabase or synchronize them across devices/browsers.
- Browser storage can still be cleared or evicted by the operating system;
  users should keep original source files as backups. Quota and IndexedDB
  failures are surfaced as notices while keeping the current in-session audio
  usable.


## SwiftF0 neural detector: integration gate

The current upstream SwiftF0 0.3.0 contract was rechecked against the
maintainer's `swift-f0` and `swift-f0-training` repositories:

- The shipped ONNX model is 135,090 bytes and has 14,386 trainable parameters.
- Input is mono float32 audio at 16 kHz with scalar `fmin` and `fmax`.
- Outputs are pitch in Hz and confidence at 16 ms frame intervals.
- Streaming needs 176 ms of lookahead; full-take analysis can use batch windows.
- The official browser build recipe pins ONNX Runtime 1.29.0, Emscripten
  4.0.23, and protoc 3.21.12, and derives a model-specific WebAssembly runtime.
- Upstream states that the model/code are MIT, but also flags that parts of
  the training data have non-commercial terms and that the legal status of
  trained weights is unsettled. This needs a product/legal decision before
  shipping the weights in a commercial release.

Sources:
- https://github.com/lars76/swift-f0
- https://github.com/lars76/swift-f0-training

The model is not yet bundled or invoked by Soufleè. Pitchy remains the
production detector until the pinned browser runtime, model assets,
preprocessing, and end-to-end correction integration are implemented and
tested. Do not treat a SwiftF0 detector-only integration as a complete
AutoPitch engine: pitch shifting and musical correction remain separate DSP
stages.


## Offline vocal pitch contour analysis

The Studio AutoPitch panel now has an **Analyze vocal** action for the selected audio region. It runs locally on the existing AudioBuffer and reports the number of stable note-like regions plus how many note centres differ from the selected key/scale target by at least 8 cents.

Implementation: src/audio/autopitch/PitchContourAnalyzer.ts.

- Downmixes mono/stereo audio and runs Pitchy in overlapping 2048-sample windows with a 256-sample hop by default.
- Records timestamped MIDI estimates and normalized Pitchy clarity values.
- Groups stable voiced frames into note-like regions, rejects low-confidence frames and very short transients, and uses median pitch to reduce vibrato from creating false note changes.
- Maps each segment's median pitch to the nearest permitted scale note and reports its pitch-centre deviation.
- Includes regression tests for vibrato tolerance, scale mapping, low-confidence rejection, short transients, and note boundaries.

This is an offline Pitchy analysis baseline, not neural inference. The Render tuned copy action now converts the stable note segments into a sample-time-aligned target-MIDI track and sends it to the AudioWorklet. During the offline render, Pitchy continues to track instantaneous F0 while the analysed note boundaries select the intended scale target. The correction curve still uses the existing confidence-aware controller and Rubber Band shifter. This is an initial analysis-guided correction path, not a neural model or a claim of commercial-grade sound quality.


## Analysis-guided offline correction track

The offline renderer accepts an optional PitchCorrectionTrack. The panel builds this from the pre-analysis contour and passes it into the AudioWorklet before OfflineAudioContext starts. The worklet maps the current detection-window end frame to the analysis track using its sample-domain hop and initial window offset. Each analysed note segment supplies a stable target MIDI note; Pitchy still supplies the instantaneous pitch and clarity used by the adaptive correction curve. Unvoiced gaps receive no target and glide back to unity. This avoids asking the live note-change hysteresis to rediscover every note boundary during the render, while keeping the low-latency live path unchanged.

The analysis track is transient for the render and is not stored as project audio. Regression tests cover note target mapping, unvoiced gaps, and sample-domain timing. The browser AudioWorklet and audible output still require hands-on verification.


## Off-main-thread vocal analysis

The selected-take analysis now runs in a dedicated module Web Worker. The main thread performs only a bounded mono downmix and transfers the Float32 PCM buffer; Pitchy frame analysis and note segmentation run in the worker, so long takes do not monopolize the Studio UI thread. The same worker-backed API is used by the Analyze vocal action and the analysis-guided offline render. Worker failures are surfaced to the caller rather than silently falling back to a potentially blocking main-thread analysis. This worker still uses Pitchy; it is not the SwiftF0 neural model.

## Reproducible SwiftF0 research build (not production-enabled)

Added `scripts/build-swiftf0-web.sh` as a pinned, checksum-verified wrapper
around the maintainer's official browser build. It pins the training repository
release commit, downloads the 135,090-byte ONNX model from that exact commit,
checks its SHA-256, and delegates the model-specific ONNX Runtime WASM build to
the upstream `web/build.sh`. It requires a pre-prepared ORT 1.29.0 /
Emscripten 4.0.23 checkout, native protoc 3.21.12, and onnxruntime-web 1.29.0.

The script refuses to run unless `SWIFTF0_RESEARCH_ONLY=1` is explicitly set.
This is intentional: the upstream training corpus is CC BY-NC-SA 4.0, so the
fact that source code and model files are described as MIT does not establish
commercial-use rights for the trained weights. This research build must not be
shipped in Soufleè or deployed to production without resolving those rights.

The script only builds the browser runtime. It does not add model binaries to
the repository, does not load SwiftF0 in the app, and does not change the
production detector. The runtime must still be evaluated against annotated
vocal takes and on iPhone/iPad Safari before any integration decision.
