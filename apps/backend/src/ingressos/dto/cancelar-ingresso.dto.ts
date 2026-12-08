import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CancelarIngressoDto {
  @ApiProperty({ example: 'Espectador desistiu da reserva' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  motivo!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
