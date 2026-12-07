import { Column, Entity } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import type { PeriodPreset, RetentionUnit } from '@repo/utils';
import { BaseEntity } from '../../../common/crud/base.entity';

@Entity('dashboard_settings')
export class DashboardSettings extends BaseEntity {
  @ApiProperty({ enum: ['ONE_MONTH', 'TWO_MONTHS', 'SIX_MONTHS', 'ONE_YEAR'] })
  @Column({ type: 'varchar', length: 20, default: 'SIX_MONTHS' })
  defaultPeriodPreset!: Exclude<PeriodPreset, 'CUSTOM'>;

  @ApiProperty({ example: 12 })
  @Column({ type: 'integer', default: 12 })
  windowValue!: number;

  @ApiProperty({ enum: ['DAY', 'MONTH', 'YEAR'] })
  @Column({ type: 'varchar', length: 10, default: 'MONTH' })
  windowUnit!: RetentionUnit;
}
