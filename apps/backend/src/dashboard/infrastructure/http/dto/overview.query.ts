import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { DashboardFilterQuery } from './dashboard-filter.query';

export class OverviewQuery extends DashboardFilterQuery {
  @ApiPropertyOptional({ enum: ['OPEN', 'REFRESH'], default: 'OPEN' })
  @IsOptional()
  @IsIn(['OPEN', 'REFRESH'])
  trigger: 'OPEN' | 'REFRESH' = 'OPEN';

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  comparePreviousYear = false;
}
