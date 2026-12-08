import { PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CriarDependenteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nomeCompleto!: string;

  @IsDateString({ strict: true }) dataNascimento!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  grauParentesco!: string;

  @IsOptional() @IsBoolean() possuiDeficiencia?: boolean | null;

  @IsOptional() @IsInt() @Min(1) tipoDeficienciaId?: number | null;
}

export class AtualizarDependenteDto extends PartialType(CriarDependenteDto, {
  skipNullProperties: false,
}) {
  @IsInt() @Min(1) version!: number;
}
