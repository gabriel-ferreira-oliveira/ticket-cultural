import { MIN_GROUP_SIZE, type ProtectedCount } from '@repo/utils';

export function protectCount(
  value: number,
  min = MIN_GROUP_SIZE,
): ProtectedCount {
  return value > 0 && value < min
    ? { value: null, suppressed: true, reason: 'SMALL_GROUP' }
    : { value, suppressed: false };
}

/**
 * Suprime células pequenas e, se apenas uma foi suprimida, suprime também a
 * menor célula visível para o valor não ser deduzido pelo total.
 */
export function protectDistribution<K extends string>(
  counts: Record<K, number>,
  min = MIN_GROUP_SIZE,
): Record<K, ProtectedCount> {
  const keys = Object.keys(counts) as K[];
  const result = {} as Record<K, ProtectedCount>;
  for (const key of keys) {
    result[key] = protectCount(counts[key], min);
  }

  if (keys.filter((key) => result[key].suppressed).length === 1) {
    const smallestVisible = keys
      .filter((key) => !result[key].suppressed && counts[key] > 0)
      .sort((a, b) => counts[a] - counts[b])[0];
    if (smallestVisible) {
      result[smallestVisible] = {
        value: null,
        suppressed: true,
        reason: 'COMPLEMENTARY',
      };
    }
  }

  return result;
}
