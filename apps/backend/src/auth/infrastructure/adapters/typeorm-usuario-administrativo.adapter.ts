import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsuarioAdministrativoPort } from '../../application/ports/usuario-administrativo.port';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

@Injectable()
export class TypeOrmUsuarioAdministrativoAdapter implements UsuarioAdministrativoPort {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorId(id: number): Promise<UsuarioRecuperacao> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .findOne({ where: { id } });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }
    return { id: usuario.id, email: usuario.email };
  }
}
