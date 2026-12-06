import { AGE_BANDS, type AgeBand } from '@repo/utils';

export function toAgeBand(age: number): AgeBand {
  if (age < 0) {
    throw new RangeError('Idade negativa');
  }
  if (age <= 12) {
    return 'AGE_0_12';
  }
  if (age <= 17) {
    return 'AGE_13_17';
  }
  if (age <= 29) {
    return 'AGE_18_29';
  }
  if (age <= 44) {
    return 'AGE_30_44';
  }
  if (age <= 59) {
    return 'AGE_45_59';
  }
  return 'AGE_60_PLUS';
}

export function ageAt(eventDate: Date, birthDate: Date): number {
  let age = eventDate.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = eventDate.getUTCMonth() - birthDate.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && eventDate.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }
  if (age < 0) {
    throw new RangeError('Idade negativa');
  }
  return age;
}

export function predominantAgeBand(
  counts: Partial<Record<AgeBand, number>>,
): AgeBand | null {
  let best: AgeBand | null = null;
  let max = 0;
  for (const band of AGE_BANDS) {
    const count = counts[band] ?? 0;
    if (count > max) {
      best = band;
      max = count;
    }
  }
  return best;
}
