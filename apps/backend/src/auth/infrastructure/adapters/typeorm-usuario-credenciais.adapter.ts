import { Injectable } from '@nestjs/common';
import { UsuarioCredenciaisPort } from '../../application/ports/usuario-credenciais.port';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { UsersService } from '../../../users/users.service';

@Injectable()
export class TypeOrmUsuarioCredenciaisAdapter implements UsuarioCredenciaisPort {
  constructor(private readonly usersService: UsersService) {}

  buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null> {
    return this.usersService.findByEmailWithPassword(email);
  }
}
