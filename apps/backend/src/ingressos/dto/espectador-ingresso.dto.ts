import { Transform } from 'class-transformer';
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
import {
  NECESSIDADES_OPERACIONAIS,
  type NecessidadeOperacional,
} from '@repo/utils';

const somenteDigitos = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/\D/g, '') : value;

export class CriarEspectadorIngressoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nome!: string;

  @Transform(somenteDigitos)
  @IsString()
  @Matches(/^\d{11}$/, { message: 'CPF deve conter 11 dígitos' })
  cpf!: string;

  @IsDateString({ strict: true })
  dataNascimento!: string;

  @IsString()
  @IsNotEmpty()
  telefone!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @Transform(somenteDigitos)
  @IsString()
  @Matches(/^\d{8}$/, { message: 'CEP deve conter 8 dígitos' })
  cep!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  endereco?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bairro?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  sexo?: string;

  @IsOptional()
  @IsIn(NECESSIDADES_OPERACIONAIS)
  necessidade?: NecessidadeOperacional;
}

export class CriarDependenteIngressoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nome!: string;

  @IsDateString({ strict: true })
  dataNascimento!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  grauParentesco!: string;

  @IsOptional()
  @IsIn(NECESSIDADES_OPERACIONAIS)
  necessidade?: NecessidadeOperacional;
}
