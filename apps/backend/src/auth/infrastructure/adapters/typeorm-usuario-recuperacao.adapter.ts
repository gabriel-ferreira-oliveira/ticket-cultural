import { Injectable } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import {
  UsuarioRecuperacaoComSenha,
  UsuarioRecuperacaoPort,
} from '../../application/ports/usuario-recuperacao.port';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

@Injectable()
export class TypeOrmUsuarioRecuperacaoAdapter implements UsuarioRecuperacaoPort {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorEmail(email: string): Promise<UsuarioRecuperacao | null> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .findOne({
        where: {
          email: email.trim().toLowerCase(),
          deletedAt: IsNull(),
        },
      });
    return usuario ? { id: usuario.id, email: usuario.email } : null;
  }

  async buscarPorEmailComSenha(
    email: string,
  ): Promise<UsuarioRecuperacaoComSenha | null> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .where('LOWER(usuario.email) = LOWER(:email)', {
        email: email.trim(),
      })
      .andWhere('usuario.deletedAt IS NULL')
      .getOne();

    return usuario
      ? {
          id: usuario.id,
          email: usuario.email,
          senhaHash: usuario.senhaHash,
        }
      : null;
  }

  async atualizarSenha(id: number, senhaHash: string): Promise<void> {
    const usuarios = this.dataSource.getRepository(UsuarioOrmEntity);
    await usuarios.update(id, {
      senhaHash,
      senhaTrocada: true,
      senhaProvisoria: false,
    });
    await usuarios.increment({ id }, 'versaoToken', 1);
  }
}
