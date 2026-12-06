import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  AGE_BANDS,
  DISABILITY_TYPES,
  PERIOD_PRESETS,
  type AgeBand,
  type DashboardFilter,
  type DisabilityType,
  type PeriodPreset,
} from '@repo/utils';

const toArray = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === '') {
    return undefined;
  }
  return Array.isArray(value) ? value : [value];
};

export class DashboardFilterQuery implements DashboardFilter {
  @ApiPropertyOptional({ enum: PERIOD_PRESETS, default: 'SIX_MONTHS' })
  @IsOptional()
  @IsIn(PERIOD_PRESETS)
  preset: PeriodPreset = 'SIX_MONTHS';

  @ApiPropertyOptional({ example: '2026-06-01' })
  @IsOptional()
  @IsISO8601({ strict: true })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsISO8601({ strict: true })
  endDate?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsString({ each: true })
  categoryIds?: string[];

  @ApiPropertyOptional({ enum: AGE_BANDS, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsIn(AGE_BANDS, { each: true })
  ageBands?: AgeBand[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsString({ each: true })
  neighborhoods?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsString({ each: true })
  postalCodes?: string[];

  @ApiPropertyOptional({ enum: DISABILITY_TYPES, isArray: true })
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @IsIn(DISABILITY_TYPES, { each: true })
  disabilityTypes?: DisabilityType[];
}
