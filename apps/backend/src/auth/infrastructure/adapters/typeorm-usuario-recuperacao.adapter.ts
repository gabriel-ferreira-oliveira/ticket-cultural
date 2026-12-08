import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsuarioRecuperacaoPort } from '../../application/ports/usuario-recuperacao.port';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

@Injectable()
export class TypeOrmUsuarioRecuperacaoAdapter implements UsuarioRecuperacaoPort {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorEmail(email: string): Promise<UsuarioRecuperacao | null> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .findOne({
        where: { email: email.trim().toLowerCase() },
      });
    return usuario ? { id: usuario.id, email: usuario.email } : null;
  }

  async atualizarSenha(id: number, senhaHash: string): Promise<void> {
    const usuarios = this.dataSource.getRepository(UsuarioOrmEntity);
    await usuarios.update(id, { senhaHash, senhaTrocada: true });
    await usuarios.increment({ id }, 'versaoToken', 1);
  }
}
