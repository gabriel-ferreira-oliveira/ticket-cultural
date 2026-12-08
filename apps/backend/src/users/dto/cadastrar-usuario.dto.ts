import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';
import type { PerfilCodigo } from '../../perfis/domain/perfil-codigo';
import { SenhaForte } from '../../common/validators/senha-forte.validator';

export class CadastrarUsuarioDto {
  @ApiProperty({ example: 'Ana da Silva', maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nomeCompleto!: string;

  @ApiProperty({ example: 'ana@exemplo.com' })
  @IsEmail()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;

  @ApiProperty({ example: '529.982.247-25' })
  @IsString()
  @IsNotEmpty()
  cpf!: string;

  @ApiProperty({
    example: '1990-04-12',
    description: 'Data no formato ISO 8601',
  })
  @IsDateString({ strict: true })
  dataNascimento!: string;

  @ApiProperty({ example: '(62) 99999-1234' })
  @IsString()
  @IsNotEmpty()
  telefone!: string;

  @ApiProperty({ example: '74000-000' })
  @IsString()
  @IsNotEmpty()
  cep!: string;

  @ApiProperty({ example: 'Rua das Flores, 123' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  endereco!: string;

  @ApiProperty({ example: 'Centro' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  bairro!: string;

  @ApiProperty({ example: 'SenhaForte@123', minLength: 8, writeOnly: true })
  @IsString()
  @IsNotEmpty()
  @SenhaForte()
  senha!: string;

  @ApiProperty({
    enum: [1, 2],
    description: '1 = Funcionário; 2 = Administrador',
  })
  @IsInt()
  @IsIn([1, 2])
  perfil!: PerfilCodigo;
}
