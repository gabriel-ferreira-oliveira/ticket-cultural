import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FilterOperator } from '@repo/utils';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { EventoPort } from '../application/ports/evento.port';
import { EventoAtivoPort } from '../application/ports/evento-ativo.port';
import { Evento } from '../entities/evento.entity';
import {
  EventoConsultaPaginada,
  EventoFilters,
} from '../utils/evento.filter.util';
import { EventoInput, UpdateEventoInput } from '../utils/evento.input.util';
import { transfer } from '../utils/evento.transfer.util';
import { obterIntervaloDoDia } from '../utils/evento.find.same-day.event';
import { Organizador } from '../../organizadores/organizador.entity';

const EVENTO_COLUMNS: Record<string, string> = {
  id: 'evento.id',
  titulo: 'evento.titulo',
  descricao: 'evento.descricao',
  antecedencia_emissao_hora: 'evento.antecedencia_emissao_hora',
  tempo_tolerancia: 'evento.tempo_tolerancia',
  status: 'evento.status',
  data_horario_inicio: 'evento.data_horario_inicio',
  data_horario_fim: 'evento.data_horario_fim',
  createdAt: 'evento.createdAt',
  updatedAt: 'evento.updatedAt',
};

const STATUS_INDISPONIVEIS_PARA_EMISSAO = ['Cancelado', 'Desabilitado'];

@Injectable()
export class EventoRepository implements EventoPort, EventoAtivoPort {
  constructor(
    @InjectRepository(Evento)
    private readonly repositorio: Repository<Evento>,
  ) {}

  async criar(eventoInput: EventoInput) {
    const evento = await transfer(eventoInput);
    if (eventoInput.id_organizador) {
      evento.organizador = Object.assign(new Organizador(), {
        id: eventoInput.id_organizador,
      });
    }
    return this.repositorio.save(evento);
  }

  async editar(id: string, eventoInput: UpdateEventoInput) {
    const existente = await this.repositorio.findOneBy({
      id,
      version: eventoInput.version,
    });
    if (!existente) {
      return null;
    }
    const atualizado = { ...existente, ...eventoInput };
    if (eventoInput.id_organizador) {
      atualizado.organizador = Object.assign(new Organizador(), {
        id: eventoInput.id_organizador,
      });
    }
    return this.repositorio.save(atualizado);
  }

  async buscar(id: string) {
    return this.repositorio.findOneBy({ id });
  }

  async existeEventoNaData(data: Date, ignorarId?: string) {
    const { inicio, fim } = obterIntervaloDoDia(data);
    const queryBuilder = this.repositorio
      .createQueryBuilder('evento')
      .where('evento.data_horario_inicio >= :inicio', { inicio })
      .andWhere('evento.data_horario_inicio < :fim', { fim });

    if (ignorarId) {
      queryBuilder.andWhere('evento.id != :ignorarId', { ignorarId });
    }

    return (await queryBuilder.getCount()) > 0;
  }

  async listar(filters: EventoFilters = {}) {
    return this.repositorio.find({ where: filters });
  }

  async listarEventosComJanelaAberta(instante: Date, limite: number | null = 2): Promise<Evento[]> {
    const consulta = this.repositorio
      .createQueryBuilder('evento')
      .where('evento.deletedAt IS NULL')
      .andWhere('evento.status NOT IN (:...statusIndisponiveis)', {
        statusIndisponiveis: STATUS_INDISPONIVEIS_PARA_EMISSAO,
      })
      .andWhere(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour') <= :instante",
        { instante },
      )
      .andWhere(
        "LEAST(evento.data_horario_inicio + (evento.tempo_tolerancia * INTERVAL '1 minute'), evento.data_horario_fim) >= :instante",
        { instante },
      )
      .orderBy('evento.data_horario_inicio', 'ASC')
      .addOrderBy('evento.id', 'ASC');

    if (limite !== null) consulta.take(limite);
    return consulta.getMany();
  }

  async listarEventosDoDia(
    inicioDoDia: Date,
    fimDoDia: Date,
    instante: Date,
  ): Promise<Evento[]> {
    return this.repositorio
      .createQueryBuilder('evento')
      .where('evento.deletedAt IS NULL')
      .andWhere('evento.status NOT IN (:...statusIndisponiveis)', {
        statusIndisponiveis: STATUS_INDISPONIVEIS_PARA_EMISSAO,
      })
      .andWhere('evento.data_horario_inicio >= :inicioDoDia', {
        inicioDoDia,
      })
      .andWhere('evento.data_horario_inicio < :fimDoDia', { fimDoDia })
      .andWhere(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour') > :instante",
        { instante },
      )
      .orderBy(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour')",
        'ASC',
      )
      .getMany();
  }

  async listarPaginado(consulta: EventoConsultaPaginada) {
    const queryBuilder = this.repositorio
      .createQueryBuilder('evento')
      .leftJoinAndSelect('evento.organizador', 'organizador');
    queryBuilder.andWhere('evento.deletedAt IS NULL');

    consulta.filters.forEach((filtro, index) => {
      const column = EVENTO_COLUMNS[filtro.field];
      if (!column) {
        throw new BusinessException(
          `Filtro pelo campo "${filtro.field}" não permitido`,
          'QUERY_FIELD_NOT_ALLOWED',
          HttpStatus.BAD_REQUEST,
        );
      }
      this.aplicarFiltro(queryBuilder, column, filtro.operator, filtro.value, index);
    });

    for (const sort of consulta.sort) {
      const column = EVENTO_COLUMNS[sort.field];
      if (!column) {
        throw new BusinessException(
          `Ordenação pelo campo "${sort.field}" não permitida`,
          'QUERY_FIELD_NOT_ALLOWED',
          HttpStatus.BAD_REQUEST,
        );
      }
      queryBuilder.addOrderBy(column, sort.order);
    }

    queryBuilder
      .skip((consulta.page - 1) * consulta.limit)
      .take(consulta.limit);
    const [items, total] = await queryBuilder.getManyAndCount();
    return { items, total };
  }

  private aplicarFiltro(
    queryBuilder: SelectQueryBuilder<Evento>,
    column: string,
    operator: FilterOperator,
    value: unknown,
    index: number,
  ): void {
    const parameter = `evento_filter_${index}`;
    switch (operator) {
      case 'eq':
        queryBuilder.andWhere(`${column} = :${parameter}`, {
          [parameter]: value,
        });
        return;
      case 'ne':
        queryBuilder.andWhere(`${column} != :${parameter}`, {
          [parameter]: value,
        });
        return;
      case 'like':
        queryBuilder.andWhere(`LOWER(${column}) LIKE LOWER(:${parameter})`, {
          [parameter]: `%${String(value)}%`,
        });
        return;
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const sqlOperator = {
          gt: '>',
          gte: '>=',
          lt: '<',
          lte: '<=',
        }[operator];
        queryBuilder.andWhere(`${column} ${sqlOperator} :${parameter}`, {
          [parameter]: value,
        });
        return;
      }
      case 'in':
        if (!Array.isArray(value) || value.length === 0) {
          throw this.invalidFilterValue(operator);
        }
        queryBuilder.andWhere(`${column} IN (:...${parameter})`, {
          [parameter]: value,
        });
        return;
      case 'between': {
        if (!Array.isArray(value) || value.length !== 2) {
          throw this.invalidFilterValue(operator);
        }
        queryBuilder.andWhere(
          `${column} BETWEEN :${parameter}_start AND :${parameter}_end`,
          {
            [`${parameter}_start`]: value[0],
            [`${parameter}_end`]: value[1],
          },
        );
      }
    }
  }

  private invalidFilterValue(operator: FilterOperator): BusinessException {
    return new BusinessException(
      `Valores inválidos para o operador "${operator}"`,
      'QUERY_PARAM_INVALID',
      HttpStatus.BAD_REQUEST,
    );
  }

  async deletar(id: string, version: number) {
    const evento = await this.repositorio.findOneBy({ id });
    if (!evento || evento.version !== version) {
      return null;
    }
    await this.repositorio.save({
      ...evento,
      deletedAt: new Date(),
    });
    return true;
  }
}
