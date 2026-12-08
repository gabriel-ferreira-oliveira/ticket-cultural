import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  ResultadoFalhaLogin,
  UsuarioCredenciaisPort,
} from '../../application/ports/usuario-credenciais.port';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MS = 10 * 60 * 1000;

@Injectable()
export class TypeOrmUsuarioCredenciaisAdapter implements UsuarioCredenciaisPort {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .innerJoinAndSelect('usuario.funcionario', 'funcionario')
      .innerJoinAndSelect('funcionario.pessoa', 'pessoa')
      .withDeleted()
      .where('LOWER(usuario.email) = LOWER(:email)', {
        email: email.trim(),
      })
      .getOne();

    if (!usuario) {
      return null;
    }

    return {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.funcionario.pessoa.nome,
      ativo: usuario.deletedAt === null,
      senha: usuario.senhaHash,
      exigeAlteracaoSenha:
        usuario.senhaProvisoria ||
        (!usuario.senhaTrocada && usuario.idPerfil !== 2),
      tentativasFalhas: usuario.tentativasFalhas,
      bloqueadoAte: usuario.bloqueadoAte,
    };
  }

  async registrarFalhaLogin(email: string): Promise<ResultadoFalhaLogin | null> {
    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(UsuarioOrmEntity);
      const usuario = await repositorio
        .createQueryBuilder('usuario')
        .setLock('pessimistic_write')
        .where('LOWER(usuario.email) = LOWER(:email)', {
          email: email.trim(),
        })
        .getOne();

      if (!usuario) {
        return null;
      }

      const agora = new Date();
      const bloqueioExpirado =
        usuario.bloqueadoAte !== null &&
        usuario.bloqueadoAte.getTime() <= agora.getTime();
      const tentativas =
        (bloqueioExpirado ? 0 : (usuario.tentativasFalhas ?? 0)) + 1;
      const bloqueadoAte =
        tentativas >= MAX_TENTATIVAS
          ? new Date(agora.getTime() + BLOQUEIO_MS)
          : null;

      await repositorio.update(usuario.id, {
        tentativasFalhas: tentativas,
        bloqueadoAte,
      });

      return { tentativas, bloqueadoAte };
    });
  }

  async limparFalhasLogin(usuarioId: number): Promise<void> {
    await this.dataSource.getRepository(UsuarioOrmEntity).update(usuarioId, {
      tentativasFalhas: 0,
      bloqueadoAte: null,
    });
  }
}
