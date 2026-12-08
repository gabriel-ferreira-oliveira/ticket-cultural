import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { SenhaForte } from '../../common/validators/senha-forte.validator';

export class ResetPasswordDto {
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

  @ApiProperty({
    example: 'NovaSenha@456',
    description:
      'Nova senha do usuário (mínimo 8 caracteres, com maiúscula, minúscula, número e caractere especial)',
  })
  @IsString({ message: 'A nova senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A nova senha é obrigatória' })
  @SenhaForte()
  novaSenha!: string;

  @ApiProperty({
    example: 'NovaSenha@456',
    description: 'Confirmação da nova senha',
  })
  @IsString({ message: 'A confirmação da senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A confirmação da senha é obrigatória' })
  confirmarNovaSenha!: string;
}
