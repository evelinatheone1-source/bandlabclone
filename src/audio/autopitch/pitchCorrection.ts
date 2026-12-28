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
