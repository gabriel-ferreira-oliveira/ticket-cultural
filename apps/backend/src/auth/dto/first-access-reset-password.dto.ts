import {ApiProperty} from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class FirstAccessResetPasswordDto {
    @ApiProperty({
    example: 'novaSenha123',
    description: 'Nova senha do usuário',
    })
    @IsString({ message: 'A senha deve ser uma string válida' })
    @IsNotEmpty({ message: 'A senha é obrigatória' })
    @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
    novaSenha!: string;
}