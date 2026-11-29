import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'usuario@ueg.br',
    description: 'E-mail cadastrado que receberá o link de recuperação',
  })
  @IsString({ message: 'O e-mail deve ser uma string válida' })
  @IsEmail({}, { message: 'O e-mail deve ser válido' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório' })
  email!: string;
}
