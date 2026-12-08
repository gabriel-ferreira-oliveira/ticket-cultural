import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import { MOTIVOS_REIMPRESSAO, type MotivoReimpressao } from '@repo/utils';

export class ReimprimirIngressoDto {
  @ApiProperty({ enum: MOTIVOS_REIMPRESSAO })
  @IsIn(MOTIVOS_REIMPRESSAO)
  motivo!: MotivoReimpressao;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
