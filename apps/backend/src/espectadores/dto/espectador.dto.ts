import { OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  ArrayMaxSize,
  ValidateNested,
  MaxLength,
  Min,
} from 'class-validator';
import { CriarDependenteDto } from './dependente.dto';

export class CriarEspectadorDto {
  @IsString() @IsNotEmpty() @MaxLength(150) nome!: string;
  @IsString() @IsNotEmpty() cpf!: string;
  @IsDateString({ strict: true }) dataNascimento!: string;
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;
  @IsString() @IsNotEmpty() telefone!: string;
  @IsString() @IsNotEmpty() cep!: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(200) endereco?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(200) bairro?: string;
  @IsOptional() @IsString() @MaxLength(200) sexo?: string;
  @IsOptional() @IsBoolean() possuiDeficiencia?: boolean | null;
  @IsOptional() @IsInt() @Min(1) tipoDeficienciaId?: number | null;
  @IsOptional()
  @IsInt()
  @Min(1)
  idTipoDeficiencia?: number;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => CriarDependenteDto)
  dependentes?: CriarDependenteDto[];
  // Campo interno preenchido na transação; não faz parte do contrato HTTP.
  declare idPessoa?: number;
}

export class AtualizarEspectadorDto extends PartialType(
  OmitType(CriarEspectadorDto, ['dependentes'] as const),
) {
  @IsInt() @Min(1) version!: number;
}
