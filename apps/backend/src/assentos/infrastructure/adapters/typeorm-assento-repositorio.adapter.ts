import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import {
  AlteracaoAssento,
  AssentoRegistro,
  AssentoRepositorioPort,
  FiltroAssento,
  NovoAssento,
} from '../../application/ports/assento-repositorio.port';
import { Assento } from '../../entities/assento.entity';

@Injectable()
export class TypeOrmAssentoRepositorioAdapter implements AssentoRepositorioPort {
  constructor(
    @InjectRepository(Assento)
    private readonly repositorio: Repository<Assento>,
    private readonly transacao: TransacaoContext,
  ) {}

  async criar(dados: NovoAssento): Promise<AssentoRegistro> {
    const repositorio = this.repositorioAtual();
    const entity = repositorio.create({
      ...dados,
      ultimoUsuarioId: dados.ultimoUsuarioId,
    });
    return this.paraRegistro(await repositorio.save(entity));
  }

  async criarEmLote(dados: NovoAssento[]): Promise<AssentoRegistro[]> {
    const repositorio = this.repositorioAtual();
    const entities = dados.map((item) =>
      repositorio.create({
        ...item,
        ultimoUsuarioId: item.ultimoUsuarioId,
      }),
    );
    const salvos = await repositorio.save(entities);
    return salvos.map((item) => this.paraRegistro(item));
  }

  async buscarPorId(id: string): Promise<AssentoRegistro | null> {
    const entity = await this.repositorioAtual().findOne({ where: { id } });
    return entity ? this.paraRegistro(entity) : null;
  }

  async carregarParaBloqueio(assentoIds: string[]): Promise<AssentoRegistro[]> {
    if (assentoIds.length === 0) {
      return [];
    }

    const repositorio = this.repositorioAtual();
    const qb = repositorio
      .createQueryBuilder('assento')
      .where('assento.id IN (:...assentoIds)', { assentoIds })
      .orderBy('assento.id', 'ASC');

    const emTransacao = this.transacao.atual() !== undefined;
    if (
      emTransacao &&
      repositorio.manager.connection.options.type === 'postgres'
    ) {
      qb.setLock('pessimistic_write');
    }

    const entities = await qb.getMany();
    return entities.map((item) => this.paraRegistro(item));
  }

  async carregarParaEmissao(
    assentoIds: string[],
  ): Promise<AssentoRegistro[]> {
    if (assentoIds.length === 0) {
      return [];
    }

    const repositorio = this.repositorioAtual();
    const qb = repositorio
      .createQueryBuilder('assento')
      .where('assento.id IN (:...assentoIds)', { assentoIds })
      .orderBy('assento.id', 'ASC');

    const emTransacao = this.transacao.atual() !== undefined;
    if (
      emTransacao &&
      repositorio.manager.connection.options.type === 'postgres'
    ) {
      // FOR SHARE: emissões simultâneas não se serializam; bloqueios
      // concorrentes (FOR UPDATE) esperam a transação terminar.
      qb.setLock('pessimistic_read');
    }

    const entities = await qb.getMany();
    return entities.map((item) => this.paraRegistro(item));
  }

  async buscarPorIdentificacao(
    fila: string,
    numero: number,
  ): Promise<AssentoRegistro | null> {
    const entity = await this.repositorioAtual().findOne({
      where: { fila, numero },
    });
    return entity ? this.paraRegistro(entity) : null;
  }

  async listar(
    filtro: FiltroAssento,
    page: number,
    limit: number,
  ): Promise<{ items: AssentoRegistro[]; total: number }> {
    const qb = this.repositorioAtual().createQueryBuilder('assento');

    if (filtro.fila) {
      qb.andWhere('assento.fila = :fila', { fila: filtro.fila });
    }
    if (filtro.numero !== undefined) {
      qb.andWhere('assento.numero = :numero', { numero: filtro.numero });
    }
    if (filtro.tipo) {
      qb.andWhere('assento.tipo = :tipo', { tipo: filtro.tipo });
    }

    qb.orderBy('assento.fila', 'ASC')
      .addOrderBy('assento.numero', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((item) => this.paraRegistro(item)),
      total,
    };
  }

  async atualizar(
    id: string,
    dados: AlteracaoAssento,
  ): Promise<AssentoRegistro | null> {
    const repositorio = this.repositorioAtual();
    const resultado = await repositorio.manager.update(
      Assento,
      { id, version: dados.version },
      {
        ...(dados.fila !== undefined ? { fila: dados.fila } : {}),
        ...(dados.numero !== undefined ? { numero: dados.numero } : {}),
        ...(dados.tipo !== undefined ? { tipo: dados.tipo } : {}),
        ...(dados.preferencial !== undefined
          ? { preferencial: dados.preferencial }
          : {}),
        ultimoUsuarioId: dados.ultimoUsuarioId,
      },
    );

    if (!resultado.affected) {
      return null;
    }

    return this.buscarPorId(id);
  }

  private repositorioAtual(): Repository<Assento> {
    return this.transacao.atual()?.getRepository(Assento) ?? this.repositorio;
  }

  private paraRegistro(entity: Assento): AssentoRegistro {
    return {
      id: entity.id,
      fila: entity.fila,
      numero: entity.numero,
      tipo: entity.tipo,
      preferencial: entity.preferencial,
      version: entity.version,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      ultimoUsuarioId: entity.ultimoUsuarioId,
    };
  }
}
