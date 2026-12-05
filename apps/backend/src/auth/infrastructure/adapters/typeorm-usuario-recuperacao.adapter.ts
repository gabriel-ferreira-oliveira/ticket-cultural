import { Injectable } from '@nestjs/common';
import { UsuarioRecuperacaoPort } from '../../application/ports/usuario-recuperacao.port';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { UsersService } from '../../../users/users.service';

@Injectable()
export class TypeOrmUsuarioRecuperacaoAdapter implements UsuarioRecuperacaoPort {
  constructor(private readonly usersService: UsersService) {}

  buscarPorEmail(email: string): Promise<UsuarioRecuperacao | null> {
    return this.usersService.findByEmail(email);
  }

  async atualizarSenha(id: string, senhaHash: string): Promise<void> {
    await this.usersService.updatePassword(id, senhaHash);
  }
}
