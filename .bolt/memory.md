# Project memory

## Product intent & audience

- Mobile-first multitrack audio recording studio (BandLab-style) built with Next.js.
- Users record multiple takes from the microphone, each as a colored clip on its own track, with a timeline and playhead for navigation.
- Primary target device: iPhone Safari — performance and touch responsiveness are first-class requirements.

## Brand personality & voice

- Professional but approachable DAW feel; UI copy is short, functional, task-oriented (no marketing fluff).

## Visual design & UX direction

- Existing design, layout, and icons must be preserved exactly — new features integrate into the current visual language, never replace it.
- Track clips: colored boxes with a bright solid top border and a dark tinted background of the same hue; live (recording) clips use the same stronger tinted treatment as finished clips.
- Track color assignment is a fixed sequence for new tracks: Red, Purple, Amber, Orange, Cyan, Emerald, Blue.
- Waveforms rendered with wavesurfer.js inside track clips, using TimelinePlugin (timeline markings) and RecordPlugin (live mic waveform during recording).
- White playhead line drawn as compositor-promoted layers for smooth movement.
- Interactions must feel instant: button taps and playhead dragging should have no perceptible lag on iPhone Safari.

## Decisions, constraints & rationale

- Use wavesurfer.js as the single waveform engine for both live recording and playback visualization.
- Recorder lifecycle: the recording surface stays mounted for the duration of a take, even if the user switches selected tracks mid-recording; recorder instances are only created for relevant tracks. This prevents teardown of active iPhone recordings.
- Playhead rendering promoted to compositor-friendly layers to avoid jank on mobile Safari.
- Microphone access requires user permission (browser prompt); no credentials/tokens involved — none stored.

## Open questions & assumptions

- Microphone permission flow has not been manually verified on real iPhone Safari hardware.
- Assumes the fixed color sequence repeats (wraps) after Blue once more than seven tracks are added — not yet confirmed.