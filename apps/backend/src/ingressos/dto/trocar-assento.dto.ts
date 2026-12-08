import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  Min,
  ValidateNested,
} from 'class-validator';
import { INGRESSO_LIMITE_ASSENTOS } from '@repo/utils';
import { AssentoDoIngressoDto } from './emitir-ingresso.dto';

export class TrocarAssentoDto {
  @ApiProperty({ type: [AssentoDoIngressoDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(INGRESSO_LIMITE_ASSENTOS)
  @ValidateNested({ each: true })
  @Type(() => AssentoDoIngressoDto)
  assentos!: AssentoDoIngressoDto[];

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
