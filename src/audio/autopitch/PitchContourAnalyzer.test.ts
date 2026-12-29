import { analyzeMonoAudio, createPitchCorrectionTrack, segmentPitchContour, type PitchContourFrame } from "./PitchContourAnalyzer"

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function frame(timeSeconds: number, midi: number | null, confidence = 0.95): PitchContourFrame {
  return { timeSeconds, midi, confidence }
}

const frames = [
  frame(0, 60.02), frame(0.02, 60.08), frame(0.04, 59.96), frame(0.06, 60.01),
  frame(0.08, 60.04), frame(0.10, 60.02), frame(0.12, 60.01),
  frame(0.14, null, 0.1),
  frame(0.16, 62.1), frame(0.18, 62.05), frame(0.20, 62.0), frame(0.22, 62.08),
  frame(0.24, 62.03), frame(0.26, 62.01), frame(0.28, 62.04),
]
const notes = segmentPitchContour(frames, [0, 2, 4, 5, 7, 9, 11], {
  minNoteDurationSeconds: 0.05,
})
assert(notes.length === 2, "Should detect two sustained notes across a short unvoiced gap")
assert(Math.abs(notes[0].midi - 60.02) < 0.1, "Median pitch should reject small vibrato")
assert(notes[0].targetMidi === 60, "C should remain in the C major scale")
assert(notes[1].targetMidi === 62, "D should remain in the C major scale")
assert(notes[1].deviationCents > 0, "Sharp note deviation should be positive")

const weakFrames = [frame(0, 60, 0.2), frame(0.02, 60, 0.2), frame(0.04, 60, 0.2), frame(0.06, 60, 0.2)]
assert(segmentPitchContour(weakFrames, [0, 2, 4, 5, 7, 9, 11]).length === 0, "Low-confidence frames must not become notes")

const shortFrames = [frame(0, 60), frame(0.02, 60)]
assert(segmentPitchContour(shortFrames, [0, 2, 4, 5, 7, 9, 11]).length === 0, "Transient detections must be discarded")

console.log("Pitch contour analyzer tests passed")

const track = createPitchCorrectionTrack({
  sampleRate: 16000,
  frameHopSeconds: 0.01,
  windowSize: 2048,
  frames: [
    frame(0.064, 60),
    frame(0.074, 60),
    frame(0.084, 62),
    frame(0.094, null, 0.1),
  ],
  notes: [
    { startSeconds: 0.06, endSeconds: 0.075, midi: 60, targetMidi: 60, confidence: 0.9, deviationCents: 0 },
    { startSeconds: 0.08, endSeconds: 0.09, midi: 62.1, targetMidi: 62, confidence: 0.9, deviationCents: 10 },
  ],
})
assert(track.targetMidi[0] === 60 && track.targetMidi[1] === 60, "Correction track should preserve the first note target")
assert(track.targetMidi[2] === 62 && Number.isNaN(track.targetMidi[3]), "Correction track should follow note boundaries and leave gaps unvoiced")
assert(track.frameHopFrames === 160 && track.frameOffsetFrames === 2048, "Correction track timing must preserve sample-domain alignment")

const sampleRate = 16000
const sine = new Float32Array(sampleRate)
for (let i = 0; i < sine.length; i++) {
  sine[i] = 0.2 * Math.sin((2 * Math.PI * 220 * i) / sampleRate)
}
const detected = analyzeMonoAudio(sine, sampleRate, [0, 2, 4, 5, 7, 9, 11], {
  minFrequency: 80,
  maxFrequency: 500,
  confidenceThreshold: 0.55,
})
const voiced = detected.frames.filter((item) => item.midi !== null)
assert(voiced.length > 20, "A clean 220 Hz test tone should produce sustained voiced frames")
const medianMidi = voiced.map((item) => item.midi as number).sort((a, b) => a - b)[Math.floor(voiced.length / 2)]
assert(Math.abs(medianMidi - 57) < 0.2, "A 220 Hz test tone should be identified near MIDI 57 (A3)")

const silence = analyzeMonoAudio(new Float32Array(sampleRate / 2), sampleRate, [0, 2, 4, 5, 7, 9, 11])
assert(silence.frames.every((item) => item.midi === null), "Digital silence must not create voiced notes")
console.log("Pitch analyzer synthetic-signal tests passed")
