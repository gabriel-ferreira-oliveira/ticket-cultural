import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import {
  AlteracaoBloqueio,
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
  NovoBloqueio,
} from '../../application/ports/bloqueio-assento-repositorio.port';
import { BloqueioAssento } from '../../entities/bloqueio-assento.entity';

@Injectable()
export class TypeOrmBloqueioAssentoRepositorioAdapter implements BloqueioAssentoRepositorioPort {
  constructor(
    @InjectRepository(BloqueioAssento)
    private readonly repositorio: Repository<BloqueioAssento>,
    private readonly transacao: TransacaoContext,
  ) {}

  async criarEmLote(dados: NovoBloqueio[]): Promise<BloqueioRegistro[]> {
    const repositorio = this.repositorioAtual();
    const entities = dados.map((item) => repositorio.create(item));
    const salvos = await repositorio.save(entities);
    return salvos.map((item) => this.paraRegistro(item));
  }

  async buscarPorId(id: string): Promise<BloqueioRegistro | null> {
    const entity = await this.repositorioAtual().findOne({ where: { id } });
    return entity ? this.paraRegistro(entity) : null;
  }

  async listarAtivosPorAssentoIds(
    assentoIds: string[],
  ): Promise<BloqueioRegistro[]> {
    if (assentoIds.length === 0) {
      return [];
    }

    const entities = await this.repositorioAtual().find({
      where: {
        assentoId: In(assentoIds),
        desbloqueadoEm: IsNull(),
      },
    });

    return entities.map((item) => this.paraRegistro(item));
  }

  async listarVigentes(eventoId: string): Promise<BloqueioRegistro[]> {
    const entities = await this.repositorioAtual()
      .createQueryBuilder('bloqueio')
      .where('bloqueio.desbloqueadoEm IS NULL')
      .andWhere(
        '(bloqueio.eventoId IS NULL OR bloqueio.eventoId = :eventoId)',
        { eventoId },
      )
      .getMany();

    return entities.map((item) => this.paraRegistro(item));
  }

  async atualizar(
    id: string,
    dados: AlteracaoBloqueio,
  ): Promise<BloqueioRegistro | null> {
    const repositorio = this.repositorioAtual();
    const resultado = await repositorio.manager.update(
      BloqueioAssento,
      { id, version: dados.version },
      {
        ...(dados.motivo !== undefined ? { motivo: dados.motivo } : {}),
        ...(dados.abrangencia !== undefined
          ? { abrangencia: dados.abrangencia }
          : {}),
        ...(dados.eventoId !== undefined ? { eventoId: dados.eventoId } : {}),
        ...(dados.observacao !== undefined
          ? { observacao: dados.observacao }
          : {}),
      },
    );

    if (!resultado.affected) {
      return null;
    }

    return this.buscarPorId(id);
  }

  async desbloquear(
    id: string,
    usuarioId: string,
    quando: Date,
  ): Promise<BloqueioRegistro | null> {
    const repositorio = this.repositorioAtual();
    const resultado = await repositorio.manager.update(
      BloqueioAssento,
      { id, desbloqueadoEm: IsNull() },
      {
        desbloqueadoEm: quando,
        usuarioDesbloqueioId: usuarioId,
      },
    );

    if (!resultado.affected) {
      return null;
    }

    return this.buscarPorId(id);
  }

  private repositorioAtual(): Repository<BloqueioAssento> {
    return (
      this.transacao.atual()?.getRepository(BloqueioAssento) ?? this.repositorio
    );
  }

  private paraRegistro(entity: BloqueioAssento): BloqueioRegistro {
    return {
      id: entity.id,
      assentoId: entity.assentoId,
      eventoId: entity.eventoId,
      motivo: entity.motivo,
      abrangencia: entity.abrangencia,
      observacao: entity.observacao,
      usuarioId: entity.usuarioId,
      bloqueadoEm: entity.bloqueadoEm,
      desbloqueadoEm: entity.desbloqueadoEm,
      usuarioDesbloqueioId: entity.usuarioDesbloqueioId,
      version: entity.version,
    };
  }
}
