import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { NECESSIDADES_OPERACIONAIS } from '@repo/utils';
import type { NecessidadeOperacional } from '../../../../application/ports/espectador.port';

export class CriarDependenteDemoDto {
  @ApiProperty({ example: 'João Souza' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nome!: string;

  @ApiProperty({ example: '2015-03-12' })
  @IsDateString()
  dataNascimento!: string;

  @ApiProperty({ example: 'Filho' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  grauParentesco!: string;

  @ApiPropertyOptional({
    enum: NECESSIDADES_OPERACIONAIS,
    nullable: true,
  })
  @IsOptional()
  @IsIn(NECESSIDADES_OPERACIONAIS)
  necessidade?: NecessidadeOperacional | null;
}
