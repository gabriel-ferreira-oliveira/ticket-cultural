import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsISO8601,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ReportPeriodBody {
  @ApiProperty({ example: '2026-06-01' })
  @IsISO8601({ strict: true })
  startDate!: string;

  @ApiProperty({ example: '2026-11-30' })
  @IsISO8601({ strict: true })
  endDate!: string;
}

export class GenerateReportBody {
  @ApiPropertyOptional({ example: '2026-06-01' })
  @IsOptional()
  @IsISO8601({ strict: true })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsISO8601({ strict: true })
  endDate?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsString()
  eventId?: string;

  @ApiPropertyOptional({ type: ReportPeriodBody })
  @IsOptional()
  @ValidateNested()
  @Type(() => ReportPeriodBody)
  comparePeriod?: ReportPeriodBody;
}
