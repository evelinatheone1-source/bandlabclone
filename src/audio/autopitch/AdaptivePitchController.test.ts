import assert from "node:assert/strict"
import { calculateAdaptiveCorrectionCents } from "./AdaptivePitchController"

const base = {
  detectedMidi: 60.2,
  targetMidi: 60,
  amount: 1,
  humanize: 0,
  confidence: 1,
}

assert.equal(
  calculateAdaptiveCorrectionCents({ ...base, detectedMidi: 60, targetMidi: 60 }),
  0,
  "an in-tune note must not be shifted",
)
assert.equal(
  calculateAdaptiveCorrectionCents({ ...base, confidence: 0 }),
  0,
  "a zero-confidence estimate must not request correction",
)
assert.equal(
  calculateAdaptiveCorrectionCents({ ...base, amount: 0 }),
  0,
  "zero amount must remain fully dry",
)

const sharp = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 61,
  targetMidi: 60,
})
const flat = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 59,
  targetMidi: 60,
})
assert.ok(sharp < 0, "a sharp note must request a downward correction")
assert.ok(flat > 0, "a flat note must request an upward correction")
assert.ok(Math.abs(sharp) <= 1200, "correction must stay within the safety bound")
assert.ok(Math.abs(flat) <= 1200, "correction must stay within the safety bound")

const lowConfidence = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 61,
  targetMidi: 60,
  confidence: 0.2,
})
const highConfidence = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 61,
  targetMidi: 60,
  confidence: 1,
})
assert.ok(
  Math.abs(lowConfidence) < Math.abs(highConfidence),
  "lower confidence must reduce correction strength",
)

const moreHuman = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 60.1,
  targetMidi: 60,
  humanize: 1,
})
const lessHuman = calculateAdaptiveCorrectionCents({
  ...base,
  detectedMidi: 60.1,
  targetMidi: 60,
  humanize: 0,
})
assert.equal(moreHuman, 0, "Humanize must widen the natural deadband")

for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
  assert.equal(
    calculateAdaptiveCorrectionCents({ ...base, detectedMidi: invalid }),
    0,
    "invalid pitch estimates must not create a pitch shift",
  )
}

console.log("AutoPitch controller tests passed")
