import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
  ) {}

  async criar(dados: NovoAssento): Promise<AssentoRegistro> {
    const entity = this.repositorio.create(dados);
    return this.paraRegistro(await this.repositorio.save(entity));
  }

  async criarEmLote(dados: NovoAssento[]): Promise<AssentoRegistro[]> {
    const salvos = await this.repositorio.manager.transaction(
      async (manager) => {
        const entities = dados.map((item) => manager.create(Assento, item));
        return manager.save(Assento, entities);
      },
    );

    return salvos.map((item) => this.paraRegistro(item));
  }

  async buscarPorId(id: string): Promise<AssentoRegistro | null> {
    const entity = await this.repositorio.findOne({ where: { id } });
    return entity ? this.paraRegistro(entity) : null;
  }

  async buscarPorIdentificacao(
    fila: string,
    numero: number,
  ): Promise<AssentoRegistro | null> {
    const entity = await this.repositorio.findOne({
      where: { fila, numero },
    });
    return entity ? this.paraRegistro(entity) : null;
  }

  async listar(
    filtro: FiltroAssento,
    page: number,
    limit: number,
  ): Promise<{ items: AssentoRegistro[]; total: number }> {
    const qb = this.repositorio.createQueryBuilder('assento');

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
    const resultado = await this.repositorio.manager.update(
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
