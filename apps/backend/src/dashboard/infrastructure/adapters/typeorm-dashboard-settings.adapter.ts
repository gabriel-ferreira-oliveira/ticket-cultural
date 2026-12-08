import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type { DashboardSettingsDto } from '@repo/utils';
import type {
  DashboardSettingsPort,
  UpdateDashboardSettingsCommand,
  UpdateDashboardSettingsResult,
} from '../../application/ports/dashboard-settings.port';
import { DashboardSettings } from '../entities/dashboard-settings.entity';

export const DASHBOARD_SETTINGS_SINGLETON_ID =
  '00000000-0000-0000-0000-000000000001';

@Injectable()
export class TypeOrmDashboardSettingsAdapter implements DashboardSettingsPort {
  constructor(
    @InjectRepository(DashboardSettings)
    private readonly repository: Repository<DashboardSettings>,
  ) {}

  async get(): Promise<DashboardSettingsDto> {
    const existing = await this.repository.findOne({
      where: { id: DASHBOARD_SETTINGS_SINGLETON_ID },
    });
    if (existing) {
      return this.toDto(existing);
    }

    const created = this.repository.create({
      id: DASHBOARD_SETTINGS_SINGLETON_ID,
      defaultPeriodPreset: 'SIX_MONTHS',
      windowValue: 12,
      windowUnit: 'MONTH',
      ultimoUsuarioId: null,
    });
    try {
      const saved = await this.repository.save(created);
      return this.toDto(saved);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const concurrent = await this.repository.findOne({
          where: { id: DASHBOARD_SETTINGS_SINGLETON_ID },
        });
        if (concurrent) {
          return this.toDto(concurrent);
        }
      }
      throw error;
    }
  }

  async update(
    command: UpdateDashboardSettingsCommand,
  ): Promise<UpdateDashboardSettingsResult> {
    const result = await this.repository
      .createQueryBuilder()
      .update(DashboardSettings)
      .set({
        defaultPeriodPreset: command.defaultPeriodPreset,
        windowValue: command.windowValue,
        windowUnit: command.windowUnit,
        ultimoUsuarioId: command.updatedBy,
        updatedAt: new Date(),
        version: () => 'version + 1',
      })
      .where('id = :id AND version = :version', {
        id: DASHBOARD_SETTINGS_SINGLETON_ID,
        version: command.expectedVersion,
      })
      .execute();

    const current = await this.get();
    return result.affected === 1
      ? { ok: true, settings: current }
      : { ok: false, current };
  }

  private toDto(entity: DashboardSettings): DashboardSettingsDto {
    return {
      defaultPeriodPreset: entity.defaultPeriodPreset,
      retention: {
        value: entity.windowValue,
        unit: entity.windowUnit,
      },
      version: entity.version,
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
