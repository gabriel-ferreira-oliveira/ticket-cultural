import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { DASHBOARD_MAX_PAGE_SIZE } from '@repo/utils';
import type {
  EventSortField,
  SortDirection,
} from '../../../application/use-cases/list-events.use-case';
import { DashboardFilterQuery } from './dashboard-filter.query';

export class ListEventsQuery extends DashboardFilterQuery {
  @ApiPropertyOptional({
    enum: ['name', 'startsAt', 'occupancyRate', 'predominantAgeBand'],
    default: 'startsAt',
  })
  @IsOptional()
  @IsIn(['name', 'startsAt', 'occupancyRate', 'predominantAgeBand'])
  sortBy?: EventSortField;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDir?: SortDirection;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(DASHBOARD_MAX_PAGE_SIZE)
  pageSize?: number;
}
