export type PitchResult = {
  frequency: number;
  midi: number;
  targetMidi: number;
  cents: number;
  ratio: number;
};

export function frequencyToMidi(frequency: number, tuningHz = 440): number {
  return 69 + 12 * Math.log2(frequency / tuningHz);
}

export function midiToFrequency(midi: number, tuningHz = 440): number {
  return tuningHz * Math.pow(2, (midi - 69) / 12);
}

/**
 * `scale` holds allowed pitch classes (0..11). The closest permitted note is
 * searched in the octave below, the current octave and the octave above.
 */
export function nearestScaleNote(midi: number, scale: number[]): number {
  if (scale.length === 0) return Math.round(midi);
  const octave = Math.floor(midi / 12) * 12;

  const candidates = [
    ...scale.map((note) => octave + note),
    ...scale.map((note) => octave - 12 + note),
    ...scale.map((note) => octave + 12 + note),
  ];

  return candidates.reduce((best, current) =>
    Math.abs(current - midi) < Math.abs(best - midi) ? current : best,
  );
}

export function calculatePitchCorrection(
  frequency: number,
  scale: number[],
  tuningHz = 440,
): PitchResult | null {
  if (!Number.isFinite(frequency) || frequency <= 0) {
    return null;
  }

  const midi = frequencyToMidi(frequency, tuningHz);
  const targetMidi = nearestScaleNote(midi, scale);
  const targetFrequency = midiToFrequency(targetMidi, tuningHz);

  return {
    frequency,
    midi,
    targetMidi,
    cents: (midi - targetMidi) * 100,
    ratio: targetFrequency / frequency,
  };
}

/**
 * Pitch ratio for a partially applied correction.
 * `amount` (0..1) blends the uncorrected pitch (ratio 1) with the fully
 * corrected target, and `humanizeCents` nudges the target for a less
 * mechanical result.
 */
export function correctionRatio(
  midi: number,
  targetMidi: number,
  amount: number,
  humanizeCents = 0,
): number {
  const blendedTarget = midi + (targetMidi - midi) * Math.min(1, Math.max(0, amount));
  const shiftSemitones = blendedTarget - midi + humanizeCents / 100;
  return Math.pow(2, shiftSemitones / 12);
}


/**
 * Returns a live pitch-shift request in cents.
 *
 * A small soft-knee deadband prevents the tuner from chasing tiny deviations
 * and detector jitter. Humanize widens that zone and relaxes the correction;
 * it does not inject random detuning into the singer's pitch.
 */
export function calculateCorrectionCents(
  detectedMidi: number,
  targetMidi: number,
  amount: number,
  humanize = 0,
): number {
  if (!Number.isFinite(detectedMidi) || !Number.isFinite(targetMidi)) return 0;

  const safeAmount = Math.min(1, Math.max(0, Number.isFinite(amount) ? amount : 0));
  const safeHumanize = Math.min(1, Math.max(0, Number.isFinite(humanize) ? humanize : 0));
  const errorCents = (targetMidi - detectedMidi) * 100;
  const deadbandCents = 2 + safeHumanize * 8;
  const outsideDeadband = Math.max(0, Math.abs(errorCents) - deadbandCents);
  const humanizedStrength = 1 - safeHumanize * 0.12;
  const correction = Math.sign(errorCents) * outsideDeadband * safeAmount * humanizedStrength;

  return Math.min(1200, Math.max(-1200, correction));
}

/** Converts a cents value to the frequency ratio expected by Rubber Band. */
export function centsToPitchRatio(cents: number): number {
  if (!Number.isFinite(cents)) return 1;
  return Math.pow(2, Math.min(1200, Math.max(-1200, cents)) / 1200);
}
