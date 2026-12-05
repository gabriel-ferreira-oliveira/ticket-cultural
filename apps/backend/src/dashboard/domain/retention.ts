import type { RetentionIndicator } from '@repo/utils';
import { addWindow } from './date-range';
import type { RetentionFact, RetentionWindow } from './facts';
import { round1 } from './occupancy';

export interface RetentionResult {
  base: number;
  returned: number;
  rate: number | null;
  returnedPersonIds: string[];
}

export function computeRetention(
  inPeriod: RetentionFact[],
  history: RetentionFact[],
  window: RetentionWindow,
): RetentionResult {
  const firstEventByPerson = new Map<string, RetentionFact>();
  for (const fact of inPeriod) {
    const current = firstEventByPerson.get(fact.personId);
    if (
      !current ||
      fact.eventStartsAt.getTime() < current.eventStartsAt.getTime()
    ) {
      firstEventByPerson.set(fact.personId, fact);
    }
  }

  const historyByPerson = new Map<string, RetentionFact[]>();
  for (const fact of history) {
    const list = historyByPerson.get(fact.personId) ?? [];
    list.push(fact);
    historyByPerson.set(fact.personId, list);
  }

  const returnedPersonIds: string[] = [];
  for (const [personId, first] of firstEventByPerson) {
    const limit = addWindow(first.eventStartsAt, window).getTime();
    const returned = (historyByPerson.get(personId) ?? []).some(
      (fact) =>
        fact.eventId !== first.eventId &&
        fact.eventStartsAt.getTime() > first.eventStartsAt.getTime() &&
        fact.eventStartsAt.getTime() <= limit,
    );
    if (returned) {
      returnedPersonIds.push(personId);
    }
  }

  const base = firstEventByPerson.size;
  return {
    base,
    returned: returnedPersonIds.length,
    rate: base === 0 ? null : round1((returnedPersonIds.length / base) * 100),
    returnedPersonIds,
  };
}

export function toRetentionWindow(settings: {
  value: number;
  unit: RetentionWindow['unit'];
}): RetentionWindow {
  return { value: settings.value, unit: settings.unit };
}

export function emptyRetentionIndicator(
  window: RetentionWindow,
): RetentionIndicator {
  return {
    rate: null,
    baseSize: { value: 0, suppressed: false },
    returned: { value: 0, suppressed: false },
    window,
    mostFrequentAgeBand: null,
  };
}
