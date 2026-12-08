import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { INGRESSO_LIMITE_ASSENTOS } from '@repo/utils';

export class AssentoDoIngressoDto {
  @ApiProperty({
    example: 'd84b2c8a-1c32-45c1-8409-51a43ffb90a1',
    format: 'uuid',
  })
  @IsUUID()
  assentoId!: string;

  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description: 'null/ausente = assento do titular',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  dependenteId?: number | null;
}

export class EmitirIngressoDto {
  @ApiProperty({
    example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'Contrato de Eventos (string temporária)',
  })
  @IsString()
  @IsNotEmpty()
  eventoId!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  espectadorId!: number;

  @ApiProperty({ type: [AssentoDoIngressoDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(INGRESSO_LIMITE_ASSENTOS)
  @ValidateNested({ each: true })
  @Type(() => AssentoDoIngressoDto)
  assentos!: AssentoDoIngressoDto[];
}
