import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { SenhaForte } from '../../common/validators/senha-forte.validator';

export class ResetPasswordAdminDto {
  @ApiProperty({
    example: 'Temporaria@123',
    description:
      'Senha temporária a ser definida pelo Administrador. O usuário deverá trocá-la no próximo login.',
  })
  @IsString({ message: 'A senha temporária deve ser uma string válida' })
  @IsNotEmpty({ message: 'A senha temporária é obrigatória' })
  @SenhaForte()
  novaSenha!: string;

  @ApiProperty({
    example: 'Temporaria@123',
    description: 'Confirmação da senha temporária',
  })
  @IsString({ message: 'A confirmação deve ser uma string válida' })
  @IsNotEmpty({ message: 'A confirmação da senha é obrigatória' })
  confirmarNovaSenha!: string;
}
