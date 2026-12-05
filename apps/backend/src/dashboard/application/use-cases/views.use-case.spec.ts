import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { GetAccessibilityUseCase } from './get-accessibility.use-case';
import { GetProfileUseCase } from './get-profile.use-case';
import { GetRetentionUseCase } from './get-retention.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardData,
  InMemoryDashboardSettings,
} from '../testing/fakes';
import { makeAttendance, makeSnapshot } from '../testing/fixtures';

const filter = { preset: 'SIX_MONTHS' as const };

describe('Casos de uso das visões', () => {
  it('nega acesso sem dashboard:read', async () => {
    const useCase = new GetProfileUseCase({
      data: new InMemoryDashboardData(() => makeSnapshot()),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    await expectBusinessError(
      useCase.execute({ actor: actorWith(), filter }),
      'DASHBOARD_ACCESS_DENIED',
    );
  });

  it('monta perfil por faixa etária e localização', async () => {
    const attendances = [
      ...Array.from({ length: 6 }, (_, i) =>
        makeAttendance({ attendeeId: `a${i}`, ageAtEvent: 50 }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeAttendance({ attendeeId: `b${i}`, ageAtEvent: 20 }),
      ),
    ];
    const useCase = new GetProfileUseCase({
      data: new InMemoryDashboardData(() =>
        makeSnapshot(undefined, attendances),
      ),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
    });
    expect(result.ageDistribution.predominantAgeBand).toBe('AGE_45_59');
    expect(result.locationDistribution.items[0]).toMatchObject({
      neighborhood: 'Centro',
      count: { value: 11, suppressed: false },
    });
  });

  it('monta acessibilidade com total e tipos', async () => {
    const attendances = Array.from({ length: 6 }, (_, i) =>
      makeAttendance({
        attendeeId: `p${i}`,
        disabilityTypes: ['VISUAL'],
      }),
    );
    const useCase = new GetAccessibilityUseCase({
      data: new InMemoryDashboardData(() =>
        makeSnapshot(undefined, attendances),
      ),
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
    });
    expect(result.totalPeople).toEqual({ value: 6, suppressed: false });
    expect(result.byType.find((item) => item.type === 'VISUAL')?.count).toEqual(
      {
        value: 6,
        suppressed: false,
      },
    );
  });

  it('usa a janela configurada no cálculo de retenção', async () => {
    const people = Array.from({ length: 6 }, (_, i) =>
      makeAttendance({
        attendeeId: `p${i}`,
        eventStartsAt: new Date('2026-01-10T00:00:00Z'),
      }),
    );
    const history = [
      ...people.map((person) => ({
        personId: person.attendeeId,
        eventId: 'e1',
        eventStartsAt: person.eventStartsAt,
      })),
      ...people.slice(0, 3).map((person) => ({
        personId: person.attendeeId,
        eventId: 'e2',
        eventStartsAt: new Date('2026-06-10T00:00:00Z'),
      })),
    ];
    const settings = new InMemoryDashboardSettings();
    settings.setRetention(6, 'MONTH');
    const useCase = new GetRetentionUseCase({
      data: new InMemoryDashboardData(() =>
        makeSnapshot(undefined, people, history),
      ),
      settings,
      accessLog: new InMemoryAccessLog(),
      clock: new FixedClock(),
    });
    const result = await useCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
      filter,
    });
    expect(result.rate).toBe(50);
    expect(result.window).toEqual({ value: 6, unit: 'MONTH' });
  });
});
