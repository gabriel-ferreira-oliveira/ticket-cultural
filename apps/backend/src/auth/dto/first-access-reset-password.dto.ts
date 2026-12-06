import {ApiProperty} from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class FirstAccessResetPasswordDto {
    @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID do usuário que está realizando a troca de senha no primeiro acesso',
    })
    @IsString({ message: 'O ID do usuário deve ser uma string válida' })
    @IsNotEmpty({ message: 'O ID do usuário é obrigatório' })
    userId!: string;
  
    @ApiProperty({
    example: 'novaSenha123',
    description: 'Nova senha do usuário',
    })
    @IsString({ message: 'A senha deve ser uma string válida' })
    @IsNotEmpty({ message: 'A senha é obrigatória' })
    @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres' })
    novaSenha!: string;
}