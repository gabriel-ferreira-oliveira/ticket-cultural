import { UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import type { PermissoesUsuarioPort } from '../../../auth/application/ports/permissoes-usuario.port';
import { DashboardController } from './dashboard.controller';
import type { CompareUseCase } from '../../application/use-cases/compare.use-case';
import type { GenerateReportUseCase } from '../../application/use-cases/generate-report.use-case';
import type { GetAccessibilityUseCase } from '../../application/use-cases/get-accessibility.use-case';
import type { GetDashboardFiltersUseCase } from '../../application/use-cases/get-dashboard-filters.use-case';
import type { GetDashboardOverviewUseCase } from '../../application/use-cases/get-dashboard-overview.use-case';
import type { GetDashboardSettingsUseCase } from '../../application/use-cases/get-dashboard-settings.use-case';
import type { GetEventDetailUseCase } from '../../application/use-cases/get-event-detail.use-case';
import type { GetProfileUseCase } from '../../application/use-cases/get-profile.use-case';
import type { GetRetentionUseCase } from '../../application/use-cases/get-retention.use-case';
import type { ListEventsUseCase } from '../../application/use-cases/list-events.use-case';
import type { UpdateDashboardSettingsUseCase } from '../../application/use-cases/update-dashboard-settings.use-case';

type MockedUseCase<T> = { execute: jest.Mock } & T;

function mockUseCase<T>(): MockedUseCase<T> {
  return {
    execute: jest.fn().mockResolvedValue({}),
  } as unknown as MockedUseCase<T>;
}

const user: AuthenticatedUser = {
  id: 'user-1',
  email: 'admin@ueg.br',
  nome: 'Administrador',
};

describe('DashboardController', () => {
  let controller: DashboardController;
  let overview: ReturnType<typeof mockUseCase<GetDashboardOverviewUseCase>>;
  let profile: ReturnType<typeof mockUseCase<GetProfileUseCase>>;
  let accessibility: ReturnType<typeof mockUseCase<GetAccessibilityUseCase>>;
  let retention: ReturnType<typeof mockUseCase<GetRetentionUseCase>>;
  let listEvents: ReturnType<typeof mockUseCase<ListEventsUseCase>>;
  let eventDetail: ReturnType<typeof mockUseCase<GetEventDetailUseCase>>;
  let compare: ReturnType<typeof mockUseCase<CompareUseCase>>;
  let report: ReturnType<typeof mockUseCase<GenerateReportUseCase>>;
  let getSettings: ReturnType<typeof mockUseCase<GetDashboardSettingsUseCase>>;
  let updateSettings: ReturnType<
    typeof mockUseCase<UpdateDashboardSettingsUseCase>
  >;
  let getFilters: ReturnType<typeof mockUseCase<GetDashboardFiltersUseCase>>;
  let permissions: PermissoesUsuarioPort;
  let obterRolesEfetivas: jest.Mock;

  beforeEach(() => {
    overview = mockUseCase<GetDashboardOverviewUseCase>();
    profile = mockUseCase<GetProfileUseCase>();
    accessibility = mockUseCase<GetAccessibilityUseCase>();
    retention = mockUseCase<GetRetentionUseCase>();
    listEvents = mockUseCase<ListEventsUseCase>();
    eventDetail = mockUseCase<GetEventDetailUseCase>();
    compare = mockUseCase<CompareUseCase>();
    report = mockUseCase<GenerateReportUseCase>();
    getSettings = mockUseCase<GetDashboardSettingsUseCase>();
    updateSettings = mockUseCase<UpdateDashboardSettingsUseCase>();
    getFilters = mockUseCase<GetDashboardFiltersUseCase>();
    obterRolesEfetivas = jest
      .fn()
      .mockResolvedValue(new Set(['dashboard:read']));
    permissions = { obterRolesEfetivas };
    controller = new DashboardController(
      overview,
      profile,
      accessibility,
      retention,
      listEvents,
      eventDetail,
      compare,
      report,
      getSettings,
      updateSettings,
      getFilters,
      permissions,
    );
  });

  it('monta o ator e encaminha a consulta do painel', async () => {
    await controller.getOverview(user, {
      preset: 'SIX_MONTHS',
      trigger: 'OPEN',
      comparePreviousYear: false,
    });
    expect(obterRolesEfetivas).toHaveBeenCalledWith('user-1');
    expect(overview.execute).toHaveBeenCalledWith({
      actor: {
        userId: 'user-1',
        name: 'Administrador',
        roles: new Set(['dashboard:read']),
      },
      filter: { preset: 'SIX_MONTHS' },
      trigger: 'OPEN',
      comparePreviousYear: false,
    });
  });

  it('encaminha filtros e paginação da lista', async () => {
    await controller.getEvents(user, {
      preset: 'SIX_MONTHS',
      sortBy: 'startsAt',
      sortDir: 'desc',
      page: 2,
      pageSize: 20,
    });
    const calls = listEvents.execute.mock.calls as Array<
      [
        {
          actor: { userId: string };
          filter: { preset: string };
          sortBy: string;
          sortDir: string;
          page: number;
          pageSize: number;
        },
      ]
    >;
    expect(calls[0][0]).toMatchObject({
      actor: { userId: 'user-1' },
      filter: { preset: 'SIX_MONTHS' },
      sortBy: 'startsAt',
      sortDir: 'desc',
      page: 2,
      pageSize: 20,
    });
  });

  it('converte período ausente em string vazia para o caso de uso', async () => {
    await controller.generateReport(user, {});
    const calls = report.execute.mock.calls as Array<
      [
        {
          actor: { userId: string };
          request: {
            startDate: string;
            endDate: string;
            categoryId?: string;
            eventId?: string;
            comparePeriod?: unknown;
          };
        },
      ]
    >;
    expect(calls[0][0].actor).toMatchObject({ userId: 'user-1' });
    expect(calls[0][0].request).toEqual({
      startDate: '',
      endDate: '',
      categoryId: undefined,
      eventId: undefined,
      comparePeriod: undefined,
    });
  });

  it('rejeita chamada sem usuário autenticado', async () => {
    await expect(controller.getDashboardSettings(null)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
