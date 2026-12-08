import { Injectable } from '@nestjs/common';
import { AtivacaoUsuarioPort } from '../../application/ports/ativacao-usuario.port';
import { UsuarioAtivado } from '../../domain/usuario-ativado';
import { UsersService } from '../../users.service';

@Injectable()
export class TypeOrmAtivacaoUsuarioAdapter implements AtivacaoUsuarioPort {
  constructor(private readonly usersService: UsersService) {}

  async ativar(id: string, atorId: number | null): Promise<UsuarioAtivado> {
    const usuario = await this.usersService.activate(
      id,
      atorId ? { id: atorId } : null,
    );

    return {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      ativo: usuario.ativo,
      version: usuario.version,
      createdAt: usuario.createdAt,
      updatedAt: usuario.updatedAt,
      deletedAt: usuario.deletedAt,
      ultimoUsuarioId: usuario.ultimoUsuarioId,
    };
  }
}
