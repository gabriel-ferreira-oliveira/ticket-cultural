import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { NECESSIDADES_OPERACIONAIS } from '@repo/utils';
import type { NecessidadeOperacional } from '../../../../application/ports/espectador.port';

export class CriarEspectadorDemoDto {
  @ApiProperty({ example: 'Maria Souza' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nome!: string;

  @ApiProperty({ example: '12345678901' })
  @IsString()
  @Matches(/^\d{11}$/, { message: 'O CPF deve conter 11 dígitos' })
  cpf!: string;

  @ApiProperty({ example: '1990-05-10' })
  @IsDateString()
  dataNascimento!: string;

  @ApiProperty({ example: '62999991234' })
  @IsString()
  @IsNotEmpty()
  telefone!: string;

  @ApiPropertyOptional({ example: 'maria@exemplo.com', nullable: true })
  @IsOptional()
  @IsEmail()
  email?: string | null;

  @ApiProperty({ example: '74000-000' })
  @IsString()
  @IsNotEmpty()
  cep!: string;

  @ApiProperty({ example: 'Rua do Teatro, 1' })
  @IsString()
  @IsNotEmpty()
  endereco!: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  @IsNotEmpty()
  bairro!: string;

  @ApiPropertyOptional({ example: 'F', nullable: true })
  @IsOptional()
  @IsString()
  sexo?: string | null;

  @ApiPropertyOptional({
    enum: NECESSIDADES_OPERACIONAIS,
    nullable: true,
  })
  @IsOptional()
  @IsIn(NECESSIDADES_OPERACIONAIS)
  necessidade?: NecessidadeOperacional | null;
}
