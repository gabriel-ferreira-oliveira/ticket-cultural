import type {
  AnalyticalReport,
  DashboardSettingsDto,
  RetentionUnit,
} from '@repo/utils';
import { parseIsoDate } from '../../domain/date-range';
import type { ReportInput } from '../../domain/report';
import { buildAnalyticalReport } from '../../domain/report';
import type {
  AccessLogEntry,
  DashboardAccessLogPort,
  DashboardDataPort,
  DashboardSettingsPort,
  SnapshotQuery,
  UpdateDashboardSettingsCommand,
  UpdateDashboardSettingsResult,
} from '../ports';
import type { Actor } from '../audit';
import type { DashboardSnapshot } from '../../domain/facts';
import type { ReportGeneratorPort } from '../ports/report-generator.port';

export class InMemoryDashboardData implements DashboardDataPort {
  readonly calls: SnapshotQuery[] = [];

  constructor(
    private readonly resolver: (query: SnapshotQuery) => DashboardSnapshot,
  ) {}

  loadSnapshot(query: SnapshotQuery): Promise<DashboardSnapshot> {
    this.calls.push(query);
    return Promise.resolve().then(() => this.resolver(query));
  }
}

export class InMemoryDashboardSettings implements DashboardSettingsPort {
  constructor(
    public current: DashboardSettingsDto = {
      defaultPeriodPreset: 'SIX_MONTHS',
      retention: { value: 12, unit: 'MONTH' },
      version: 1,
      updatedAt: '2026-11-30T12:00:00.000Z',
    },
  ) {}

  get(): Promise<DashboardSettingsDto> {
    return Promise.resolve(this.current);
  }

  update(
    command: UpdateDashboardSettingsCommand,
  ): Promise<UpdateDashboardSettingsResult> {
    if (command.expectedVersion !== this.current.version) {
      return Promise.resolve({ ok: false, current: this.current });
    }
    this.current = {
      defaultPeriodPreset: command.defaultPeriodPreset,
      retention: {
        value: command.windowValue,
        unit: command.windowUnit,
      },
      version: this.current.version + 1,
      updatedAt: '2026-12-05T12:00:00.000Z',
    };
    return Promise.resolve({ ok: true, settings: this.current });
  }

  setRetention(value: number, unit: RetentionUnit): void {
    this.current = {
      ...this.current,
      retention: { value, unit },
    };
  }
}

export class InMemoryAccessLog implements DashboardAccessLogPort {
  readonly entries: AccessLogEntry[] = [];
  failNext = false;

  record(entry: AccessLogEntry): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      return Promise.reject(new Error('log indisponível'));
    }
    this.entries.push(entry);
    return Promise.resolve();
  }
}

export class FixedClock {
  constructor(
    private readonly iso = '2026-11-30T15:00:00.000Z',
    private readonly localIso = '2026-11-30',
  ) {}

  now(): Date {
    return new Date(this.iso);
  }

  todayLocal(): Date {
    return parseIsoDate(this.localIso);
  }
}

export const actorWith = (...permissions: string[]): Actor => ({
  userId: 'user-1',
  name: 'Administrador',
  roles: new Set(permissions),
});

export class RecordingReportGenerator implements ReportGeneratorPort {
  readonly inputs: ReportInput[] = [];

  generate(input: ReportInput): Promise<AnalyticalReport> {
    this.inputs.push(input);
    return Promise.resolve(buildAnalyticalReport(input));
  }
}

export async function expectBusinessError(
  promise: Promise<unknown>,
  code: string,
): Promise<void> {
  await expect(promise).rejects.toMatchObject({ code });
}
