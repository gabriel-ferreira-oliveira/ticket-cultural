import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Min, ValidateNested } from 'class-validator';
import {
  RETENTION_UNITS,
  type PeriodPreset,
  type RetentionUnit,
} from '@repo/utils';

const DEFAULT_PERIODS: Exclude<PeriodPreset, 'CUSTOM'>[] = [
  'ONE_MONTH',
  'TWO_MONTHS',
  'SIX_MONTHS',
  'ONE_YEAR',
];

export class RetentionSettingsBody {
  @ApiProperty({ example: 12, minimum: 1 })
  @IsInt()
  @Min(1)
  value!: number;

  @ApiProperty({ enum: RETENTION_UNITS })
  @IsIn(RETENTION_UNITS)
  unit!: RetentionUnit;
}

export class UpdateDashboardSettingsBody {
  @ApiProperty({ enum: DEFAULT_PERIODS })
  @IsIn(DEFAULT_PERIODS)
  defaultPeriodPreset!: Exclude<PeriodPreset, 'CUSTOM'>;

  @ApiProperty({ type: RetentionSettingsBody })
  @ValidateNested()
  @Type(() => RetentionSettingsBody)
  retention!: RetentionSettingsBody;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
