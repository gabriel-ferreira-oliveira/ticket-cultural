import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import {
  IngressoConsultaPort,
} from '../../../assentos/application/ports/ingresso-consulta.port';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';
import { Ingresso } from '../../entities/ingresso.entity';

@Injectable()
export class TypeOrmIngressoConsultaAdapter
  implements IngressoConsultaPort
{
  constructor(
    @InjectRepository(IngressoAssento)
    private readonly repositorio: Repository<IngressoAssento>,
    private readonly transacao: TransacaoContext,
  ) {}

  async buscarAssentosComIngresso(
    assentoIds: string[],
  ): Promise<Set<string>> {
    return this.buscarValidos(assentoIds);
  }

  async buscarAssentosComIngressoFuturo(
    assentoIds: string[],
  ): Promise<Set<string>> {
    if (assentoIds.length === 0) {
      return new Set();
    }

    const agora = new Date();
    const linhas = await this.repositorioAtual()
      .createQueryBuilder('assento')
      .innerJoin(
        Ingresso,
        'ingresso',
        'ingresso.id = assento.ingresso_id',
      )
      .select('assento.assento_id', 'assentoId')
      .where('assento.assento_id IN (:...assentoIds)', { assentoIds })
      .andWhere('assento.status = :status', { status: 'VALIDO' })
      .andWhere('ingresso.status = :status', { status: 'VALIDO' })
      .andWhere('ingresso.evento_fim > :agora', { agora })
      .distinct(true)
      .getRawMany<{ assentoId: string }>();

    return new Set(linhas.map((linha) => linha.assentoId));
  }

  async buscarAssentosComIngressoValidoNoEscopo(
    assentoIds: string[],
    eventoId?: string | null,
  ): Promise<Set<string>> {
    return this.buscarValidos(assentoIds, eventoId);
  }

  private async buscarValidos(
    assentoIds: string[],
    eventoId?: string | null,
  ): Promise<Set<string>> {
    if (assentoIds.length === 0) {
      return new Set();
    }

    const qb = this.repositorioAtual()
      .createQueryBuilder('assento')
      .select('assento.assento_id', 'assentoId')
      .where('assento.assento_id IN (:...assentoIds)', { assentoIds })
      .andWhere('assento.status = :status', { status: 'VALIDO' });

    if (eventoId) {
      qb.andWhere('assento.evento_id = :eventoId', { eventoId });
    }

    const linhas = await qb
      .distinct(true)
      .getRawMany<{ assentoId: string }>();

    return new Set(linhas.map((linha) => linha.assentoId));
  }

  private repositorioAtual(): Repository<IngressoAssento> {
    return (
      this.transacao.atual()?.getRepository(IngressoAssento) ??
      this.repositorio
    );
  }
}
