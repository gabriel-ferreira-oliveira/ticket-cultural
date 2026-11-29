import { Injectable } from '@nestjs/common';
import { UsuarioAdministrativoPort } from '../../application/ports/usuario-administrativo.port';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { UsersService } from '../../../users/users.service';

@Injectable()
export class TypeOrmUsuarioAdministrativoAdapter implements UsuarioAdministrativoPort {
  constructor(private readonly usersService: UsersService) {}

  async buscarPorId(id: string): Promise<UsuarioRecuperacao> {
    const usuario = await this.usersService.findById(id);
    return { id: usuario.id, email: usuario.email };
  }
}
