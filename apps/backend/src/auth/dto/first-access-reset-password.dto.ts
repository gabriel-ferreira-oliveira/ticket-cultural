import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { SenhaForte } from '../../common/validators/senha-forte.validator';

export class FirstAccessResetPasswordDto {
  @ApiProperty({
    example: 'NovaSenha@123',
    description:
      'Nova senha do usuário (mínimo 8 caracteres, com maiúscula, minúscula, número e caractere especial)',
  })
  @IsString({ message: 'A senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A senha é obrigatória' })
  @SenhaForte()
  novaSenha!: string;

  @ApiProperty({
    example: 'NovaSenha@123',
    description: 'Confirmação da nova senha',
  })
  @IsString({ message: 'A confirmação da senha deve ser uma string válida' })
  @IsNotEmpty({ message: 'A confirmação da senha é obrigatória' })
  confirmarNovaSenha!: string;
}
