import { ArrayMaxSize, ArrayUnique, IsArray, IsString } from 'class-validator';
import { TV_LIMITE_ASSENTOS } from '@repo/utils';

export class DestacarAssentosTvDto {
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(TV_LIMITE_ASSENTOS)
  @IsString({ each: true })
  assentoIds!: string[];
}
