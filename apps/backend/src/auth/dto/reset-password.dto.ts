import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { SenhaForte } from '../../common/validators/senha-forte.validator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'd84b2c8a-1c32-45c1-8409-51a43ffb90a1',
    description: 'Token de recuperação enviado por e-mail',
  })
  @IsString({ message: 'O token deve ser uma string válida' })
  @IsNotEmpty({ message: 'O token é obrigatório' })
  token!: string;

  @ApiProperty({
    example: 'NovaSenha@456',
    description:
      'Nova senha do usuário (mínimo 8 caracteres, com maiúscula, minúscula, número e caractere especial)',
  })
  @IsString({ message: 'A nova senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A nova senha é obrigatória' })
  @SenhaForte()
  newPassword!: string;

  @ApiProperty({
    example: 'NovaSenha@456',
    description: 'Confirmação da nova senha',
  })
  @IsString({ message: 'A confirmação da senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A confirmação da senha é obrigatória' })
  confirmarNovaSenha!: string;
}
