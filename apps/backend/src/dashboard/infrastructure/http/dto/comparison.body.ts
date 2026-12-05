import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { COMPARISON_KINDS, type ComparisonKind } from '@repo/utils';

export class ComparisonItemBody {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({ example: '2026-06-01' })
  @IsOptional()
  @IsISO8601({ strict: true })
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30' })
  @IsOptional()
  @IsISO8601({ strict: true })
  endDate?: string;

  @ApiPropertyOptional({ example: 'Junho de 2026' })
  @IsOptional()
  @IsString()
  label?: string;
}

export class CreateComparisonBody {
  @ApiProperty({ enum: COMPARISON_KINDS })
  @IsIn(COMPARISON_KINDS)
  kind!: ComparisonKind;

  @ApiProperty({ type: [ComparisonItemBody] })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ComparisonItemBody)
  items!: ComparisonItemBody[];
}
