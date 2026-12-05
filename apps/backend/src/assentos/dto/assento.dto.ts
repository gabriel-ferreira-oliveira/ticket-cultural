import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TIPOS_ASSENTO } from '@repo/utils';
import type { TipoAssento } from '@repo/utils';

const IDENTIFICACAO_REGEX = /^([A-K]|IMP)0*[1-9]\d*$/i;

export class CreateAssentoBodyDto {
  @ApiProperty({ example: 'C14', description: 'Fileira + número' })
  @IsString()
  @Matches(IDENTIFICACAO_REGEX, {
    message: 'A identificação deve seguir o formato C14 ou IMP1',
  })
  identificacao!: string;

  @ApiProperty({ enum: TIPOS_ASSENTO, example: 'SIMPLES' })
  @IsEnum(TIPOS_ASSENTO)
  tipo!: TipoAssento;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  preferencial?: boolean;
}

export class PreviewSequenceBodyDto {
  @ApiProperty({ example: 'A', description: 'Fileira de A a K' })
  @IsString()
  @Matches(/^[A-K]$/i, { message: 'O prefixo deve ser uma fileira de A a K' })
  prefixo!: string;

  @ApiProperty({ example: 1 })
  @IsEnum(TIPOS_ASSENTO)
  tipo!: TipoAssento;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(39)
  inicio!: number;

  @ApiProperty({ example: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(39)
  fim!: number;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  preferencial?: boolean;
}
