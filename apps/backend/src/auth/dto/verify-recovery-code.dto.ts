import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class VerifyRecoveryCodeDto {
  @ApiProperty({
    example: 'usuario@ueg.br',
    description: 'E-mail cadastrado que recebeu o código',
  })
  @IsEmail({}, { message: 'O e-mail deve ser válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;

  @ApiProperty({
    example: '123456',
    description: 'Código de recuperação de 6 dígitos',
  })
  @IsString({ message: 'O código deve ser uma string válida' })
  @Length(6, 6, { message: 'O código deve ter 6 dígitos' })
  @Matches(/^\d{6}$/, { message: 'O código deve conter apenas 6 dígitos' })
  codigo!: string;
}
