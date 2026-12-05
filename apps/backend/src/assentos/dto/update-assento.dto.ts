import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { TIPOS_ASSENTO } from '@repo/utils';
import type { TipoAssento } from '@repo/utils';

const IDENTIFICACAO_REGEX = /^([A-K]|IMP)0*[1-9]\d*$/i;

export class UpdateAssentoBodyDto {
  @ApiPropertyOptional({ example: 'C15', description: 'Fileira + número' })
  @IsOptional()
  @IsString()
  @Matches(IDENTIFICACAO_REGEX, {
    message: 'A identificação deve seguir o formato C14 ou IMP1',
  })
  identificacao?: string;

  @ApiPropertyOptional({ enum: TIPOS_ASSENTO, example: 'DUPLO' })
  @IsOptional()
  @IsEnum(TIPOS_ASSENTO)
  tipo?: TipoAssento;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  preferencial?: boolean;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
