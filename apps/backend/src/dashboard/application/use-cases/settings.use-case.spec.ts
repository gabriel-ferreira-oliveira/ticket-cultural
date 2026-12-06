import { DASHBOARD_PERMISSIONS } from '@repo/utils';
import { GetDashboardSettingsUseCase } from './get-dashboard-settings.use-case';
import { UpdateDashboardSettingsUseCase } from './update-dashboard-settings.use-case';
import {
  actorWith,
  expectBusinessError,
  FixedClock,
  InMemoryAccessLog,
  InMemoryDashboardSettings,
} from '../testing/fakes';

function build() {
  const settings = new InMemoryDashboardSettings();
  const accessLog = new InMemoryAccessLog();
  return {
    settings,
    accessLog,
    getUseCase: new GetDashboardSettingsUseCase({
      settings,
      accessLog,
      clock: new FixedClock(),
    }),
    updateUseCase: new UpdateDashboardSettingsUseCase({
      settings,
      accessLog,
      clock: new FixedClock(),
    }),
  };
}

describe('Configurações do painel', () => {
  it('devolve as configurações para o Administrador', async () => {
    const { getUseCase } = build();
    const result = await getUseCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.READ),
    });
    expect(result.defaultPeriodPreset).toBe('SIX_MONTHS');
    expect(result.retention).toEqual({ value: 12, unit: 'MONTH' });
  });

  it('atualiza período padrão e janela com concorrência otimista', async () => {
    const { updateUseCase } = build();
    const result = await updateUseCase.execute({
      actor: actorWith(DASHBOARD_PERMISSIONS.SETTINGS),
      settings: {
        defaultPeriodPreset: 'ONE_MONTH',
        retention: { value: 6, unit: 'MONTH' },
        version: 1,
      },
    });
    expect(result).toMatchObject({
      defaultPeriodPreset: 'ONE_MONTH',
      retention: { value: 6, unit: 'MONTH' },
      version: 2,
    });
  });

  it('rejeita versão desatualizada com conflito', async () => {
    const { updateUseCase } = build();
    await expectBusinessError(
      updateUseCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.SETTINGS),
        settings: {
          defaultPeriodPreset: 'SIX_MONTHS',
          retention: { value: 12, unit: 'MONTH' },
          version: 99,
        },
      }),
      'DASHBOARD_SETTINGS_CONFLICT',
    );
  });

  it('rejeita janela inválida', async () => {
    const { updateUseCase } = build();
    await expectBusinessError(
      updateUseCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.SETTINGS),
        settings: {
          defaultPeriodPreset: 'SIX_MONTHS',
          retention: { value: 0, unit: 'MONTH' },
          version: 1,
        },
      }),
      'DASHBOARD_RETENTION_WINDOW_INVALID',
    );
  });

  it('nega alteração sem dashboard:settings', async () => {
    const { updateUseCase } = build();
    await expectBusinessError(
      updateUseCase.execute({
        actor: actorWith(DASHBOARD_PERMISSIONS.READ),
        settings: {
          defaultPeriodPreset: 'SIX_MONTHS',
          retention: { value: 12, unit: 'MONTH' },
          version: 1,
        },
      }),
      'DASHBOARD_ACCESS_DENIED',
    );
  });
});
