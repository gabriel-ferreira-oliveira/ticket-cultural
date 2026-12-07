import { Injectable } from '@nestjs/common';
import { EntityManager, In, IsNull } from 'typeorm';
import { ADMIN_PERFIL_NOME } from '@repo/utils';
import { TransactionRunner } from '../../../common/crud/transaction-runner';
import {
  AcaoSincronizacao,
  FuncionalidadeSincronizacao,
  PerfilSincronizacao,
} from '../../domain/sincronizacao-roles';
import { SincronizacaoRolesRepositorioPort } from '../../application/ports/sincronizacao-roles-repositorio.port';
import { SincronizacaoRolesTransacaoPort } from '../../application/ports/sincronizacao-roles-transacao.port';
import { Funcionalidade } from '../../entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../../entities/funcionalidade-acao.entity';
import { Perfil } from '../../entities/perfil.entity';

class TypeOrmSincronizacaoRolesRepositorio implements SincronizacaoRolesRepositorioPort {
  constructor(private readonly manager: EntityManager) {}

  private get acaoRepo() {
    return this.manager.getRepository(FuncionalidadeAcao);
  }

  private get funcRepo() {
    return this.manager.getRepository(Funcionalidade);
  }

  private get perfilRepo() {
    return this.manager.getRepository(Perfil);
  }

  async listarAcoesAtivas(): Promise<AcaoSincronizacao[]> {
    const acoes = await this.acaoRepo.find({
      where: { deletedAt: IsNull() },
      relations: ['funcionalidade'],
    });
    return acoes.map((acao) => this.mapAcao(acao));
  }

  async removerAcao(acaoId: string): Promise<void> {
    const acao = await this.acaoRepo.findOne({ where: { id: acaoId } });
    if (acao) {
      await this.acaoRepo.softRemove(acao);
    }
  }

  async listarFuncionalidadesAtivas(): Promise<FuncionalidadeSincronizacao[]> {
    const funcionalidades = await this.funcRepo.find({
      where: { deletedAt: IsNull() },
      relations: ['acoes'],
    });
    return funcionalidades.map((func) => this.mapFuncionalidade(func));
  }

  async removerFuncionalidade(funcionalidadeId: string): Promise<void> {
    const funcionalidade = await this.funcRepo.findOne({
      where: { id: funcionalidadeId },
    });
    if (funcionalidade) {
      await this.funcRepo.softRemove(funcionalidade);
    }
  }

  async criarFuncionalidade(
    nome: string,
  ): Promise<FuncionalidadeSincronizacao> {
    const funcionalidade = this.funcRepo.create({ nome });
    const saved = await this.funcRepo.save(funcionalidade);
    return this.mapFuncionalidade(saved);
  }

  async criarAcao(funcionalidadeId: string, acao: string): Promise<void> {
    const novaAcao = this.acaoRepo.create({ funcionalidadeId, acao });
    await this.acaoRepo.save(novaAcao);
  }

  async buscarPerfilAdministrador(): Promise<PerfilSincronizacao | null> {
    const perfil = await this.perfilRepo.findOne({
      where: { nome: ADMIN_PERFIL_NOME },
      relations: ['acoes'],
    });
    if (!perfil) {
      return null;
    }
    return {
      id: perfil.id,
      nome: perfil.nome,
      acaoIds: (perfil.acoes ?? []).map((acao) => acao.id),
    };
  }

  async criarPerfilAdministrador(acaoIds: string[]): Promise<void> {
    const funcionarioExistente = await this.perfilRepo.findOne({
      where: { id: 1 },
    });
    if (!funcionarioExistente) {
      const funcionario = this.perfilRepo.create({
        id: 1,
        nome: 'Funcionário',
        ativo: true,
        sistema: true,
        acoes: [],
        ultimoUsuarioId: null,
      });
      await this.perfilRepo.save(funcionario);
    }

    const acoes = acaoIds.length
      ? await this.acaoRepo.findBy({ id: In(acaoIds) })
      : [];
    const perfil = this.perfilRepo.create({
      id: 2,
      nome: ADMIN_PERFIL_NOME,
      ativo: true,
      sistema: true,
      acoes,
      ultimoUsuarioId: null,
    });
    await this.perfilRepo.save(perfil);
  }

  async atualizarAcoesPerfil(
    perfilId: number,
    acaoIds: string[],
  ): Promise<void> {
    const perfil = await this.perfilRepo.findOne({
      where: { id: perfilId },
      relations: ['acoes'],
    });
    if (!perfil) {
      return;
    }

    const acoes = acaoIds.length
      ? await this.acaoRepo.findBy({ id: In(acaoIds) })
      : [];
    perfil.acoes = acoes;
    await this.perfilRepo.save(perfil);
  }

  private mapAcao(acao: FuncionalidadeAcao): AcaoSincronizacao {
    return {
      id: acao.id,
      acao: acao.acao,
      funcionalidadeId: acao.funcionalidadeId,
      funcionalidadeNome: acao.funcionalidade?.nome ?? '',
      deletedAt: acao.deletedAt,
    };
  }

  private mapFuncionalidade(
    funcionalidade: Funcionalidade,
  ): FuncionalidadeSincronizacao {
    return {
      id: funcionalidade.id,
      nome: funcionalidade.nome,
      deletedAt: funcionalidade.deletedAt,
      acoes: (funcionalidade.acoes ?? []).map((acao) => ({
        id: acao.id,
        acao: acao.acao,
        funcionalidadeId: funcionalidade.id,
        funcionalidadeNome: funcionalidade.nome,
        deletedAt: acao.deletedAt,
      })),
    };
  }
}

@Injectable()
export class TypeOrmSincronizacaoRolesAdapter implements SincronizacaoRolesTransacaoPort {
  constructor(private readonly runner: TransactionRunner) {}

  executar<T>(
    trabalho: (repositorio: SincronizacaoRolesRepositorioPort) => Promise<T>,
  ): Promise<T> {
    return this.runner.runInTransaction((manager) =>
      trabalho(new TypeOrmSincronizacaoRolesRepositorio(manager)),
    );
  }
}
