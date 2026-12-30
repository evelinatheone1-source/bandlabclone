/**
 * Confidence-aware correction curve for live vocal tuning.
 *
 * This is deliberately a small deterministic DSP controller, not an AI model.
 * It reduces over-correction around note centres and avoids chasing low-
 * confidence pitch estimates. It does not claim to identify musical intent
 * or preserve vibrato perfectly; those require a dedicated offline analysis
 * model and listening tests.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function smoothstep01(value: number): number {
  const x = clamp(value, 0, 1)
  return x * x * (3 - 2 * x)
}

export interface AdaptiveCorrectionOptions {
  detectedMidi: number
  targetMidi: number
  amount: number
  humanize: number
  confidence: number
}

/**
 * Returns the pitch-shift request in cents.
 *
 * - A confidence-aware floor reduces twitching when the detector is uncertain.
 * - A soft-knee curve leaves small deviations alone instead of flattening
 *   every movement around the note centre.
 * - Humanize widens the natural zone; it never adds random detuning.
 * - The requested shift is bounded to one octave as a final safety guard.
 */
export function calculateAdaptiveCorrectionCents({
  detectedMidi,
  targetMidi,
  amount,
  humanize,
  confidence,
}: AdaptiveCorrectionOptions): number {
  if (!Number.isFinite(detectedMidi) || !Number.isFinite(targetMidi)) return 0

  const safeAmount = clamp(Number.isFinite(amount) ? amount : 0, 0, 1)
  const safeHumanize = clamp(Number.isFinite(humanize) ? humanize : 0, 0, 1)
  const safeConfidence = clamp(Number.isFinite(confidence) ? confidence : 0, 0, 1)
  if (safeAmount === 0 || safeConfidence < 0.05) return 0

  const errorCents = (targetMidi - detectedMidi) * 100
  const magnitude = Math.abs(errorCents)
  const deadband = 3 + safeHumanize * 12
  const fullCorrectionAt = 42 + safeHumanize * 38
  if (magnitude <= deadband) return 0

  const knee = smoothstep01((magnitude - deadband) / (fullCorrectionAt - deadband))
  // Confidence influences strength gently rather than switching the tuner on/off.
  const confidenceWeight = 0.72 + safeConfidence * 0.28
  const strength = safeAmount * knee * confidenceWeight
  const correction = Math.sign(errorCents) * magnitude * strength

  return clamp(correction, -1200, 1200)
}
