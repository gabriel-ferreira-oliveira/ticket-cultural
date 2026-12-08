import { Injectable } from '@nestjs/common';
import type { TrocaSenhaPrimeiroAcessoPort } from '../../application/ports/troca-senha-primeiro-acesso.port';
import { UsuarioTrocaSenhaInicial } from '../../domain/usuario-troca-senha';
import type { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull } from 'typeorm';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

@Injectable()
export class TrocaSenhaPrimeiroAcessoAdapter implements TrocaSenhaPrimeiroAcessoPort {
  constructor(
    @InjectRepository(UsuarioOrmEntity)
    private readonly user: Repository<UsuarioOrmEntity>,
  ) {}

  async buscaParaTrocaInicial(
    userId: number,
  ): Promise<UsuarioTrocaSenhaInicial | null> {
    const usuario = await this.user
      .createQueryBuilder('user')
      .addSelect('user.senhaHash')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!usuario || usuario.deletedAt) {
      return null;
    }
    return {
      id: usuario.id,
      exigeTrocaSenha:
        usuario.senhaProvisoria ||
        (!usuario.senhaTrocada && usuario.idPerfil !== 2),
      senhaHash: usuario.senhaHash,
    };
  }

  async trocarSenhaPrimeiroAcesso(
    userId: number,
    senhaHash: string,
  ): Promise<boolean> {
    const resultado = await this.user.update(
      { id: userId, deletedAt: IsNull() },
      { senhaHash, senhaTrocada: true, senhaProvisoria: false },
    );

    return resultado.affected === 1;
  }
}
