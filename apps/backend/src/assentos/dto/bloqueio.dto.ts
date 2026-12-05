import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import type { AbrangenciaBloqueio, MotivoBloqueio } from '@repo/utils';
import { ABRANGENCIAS_BLOQUEIO, MOTIVOS_BLOQUEIO } from '@repo/utils';

export class CreateBlockBodyDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  assentoIds!: string[];

  @ApiProperty({ enum: MOTIVOS_BLOQUEIO })
  @IsEnum(MOTIVOS_BLOQUEIO)
  motivo!: MotivoBloqueio;

  @ApiProperty({ enum: ABRANGENCIAS_BLOQUEIO })
  @IsEnum(ABRANGENCIAS_BLOQUEIO)
  abrangencia!: AbrangenciaBloqueio;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf((dto: CreateBlockBodyDto) => dto.abrangencia === 'EVENTO')
  @IsUUID('4')
  eventoId?: string | null;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  observacao?: string | null;
}

export class UpdateBlockBodyDto {
  @ApiPropertyOptional({ enum: MOTIVOS_BLOQUEIO })
  @IsOptional()
  @IsEnum(MOTIVOS_BLOQUEIO)
  motivo?: MotivoBloqueio;

  @ApiPropertyOptional({ enum: ABRANGENCIAS_BLOQUEIO })
  @IsOptional()
  @IsEnum(ABRANGENCIAS_BLOQUEIO)
  abrangencia?: AbrangenciaBloqueio;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  eventoId?: string | null;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  observacao?: string | null;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}

export class UnblockSeatsBodyDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  bloqueioIds!: string[];
}
