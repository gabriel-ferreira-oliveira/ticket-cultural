import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { SITUACOES_NO_EVENTO, TIPOS_ASSENTO } from '@repo/utils';
import type { SituacaoNoEvento, TipoAssento } from '@repo/utils';

const IDENTIFICACAO_REGEX = /^([A-K]|IMP)0*[1-9]\d*$/i;

export class FilterAssentosQueryDto {
  @ApiPropertyOptional({ example: 'C14' })
  @IsOptional()
  @IsString()
  @Matches(IDENTIFICACAO_REGEX, {
    message: 'A identificação deve seguir o formato C14 ou IMP1',
  })
  identificacao?: string;

  @ApiPropertyOptional({ enum: TIPOS_ASSENTO })
  @IsOptional()
  @IsEnum(TIPOS_ASSENTO)
  tipo?: TipoAssento;

  @ApiPropertyOptional({ enum: SITUACOES_NO_EVENTO })
  @IsOptional()
  @IsEnum(SITUACOES_NO_EVENTO)
  situacao?: SituacaoNoEvento;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  eventoId?: string;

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
  @Max(100)
  limit?: number;
}
