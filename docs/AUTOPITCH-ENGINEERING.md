# AutoPitch engineering notes

## Current live signal path

`Microphone → AudioWorklet → Pitchy F0 estimate → scale target → smoothed cents correction → Rubber Band LiveShifter WASM → output`

The live path processes locally in the browser and does not upload microphone audio. Pitchy supplies a monophonic fundamental-frequency estimate; Rubber Band performs pitch shifting.

## Improvements in this revision

- A three-frame median filter rejects isolated pitch-estimation spikes before note tracking.
- Humanize now uses a deterministic soft-knee correction curve. It no longer injects random target detuning. Small deviations are left alone, while larger note-centre errors are corrected according to Amount and Humanize.
- Worklet status reports Pitchy confidence, and the AutoPitch panel displays it as a tracking meter.
- The production build regenerates `public/wasm/auto-pitch.worklet.js` from the TypeScript source before Next.js compiles the app, preventing source/bundle drift.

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
