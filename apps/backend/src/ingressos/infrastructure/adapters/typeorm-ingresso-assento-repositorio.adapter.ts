import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';
import {
  CriarIngressoAssentoInput,
  IngressoAssentoRepositorioPort,
} from '../../application/ports/ingresso-assento-repositorio.port';

@Injectable()
export class TypeOrmIngressoAssentoRepositorioAdapter
  implements IngressoAssentoRepositorioPort
{
  constructor(
    @InjectRepository(IngressoAssento)
    private readonly repositorio: Repository<IngressoAssento>,
    private readonly transacao: TransacaoContext,
  ) {}

  async criar(dados: CriarIngressoAssentoInput): Promise<IngressoAssento> {
    const repositorio = this.repositorioAtual();
    const { usuarioId, ...resto } = dados;
    try {
      return await repositorio.save(
        repositorio.create({
          ...resto,
          ingressoDependenteId: resto.ingressoDependenteId ?? null,
          ultimoUsuarioId: usuarioId,
        }),
      );
    } catch (erro) {
      if (this.ehViolacaoUnica(erro)) {
        throw new BusinessException(
          'O assento já está ocupado por outro ingresso',
          'TICKET_SEAT_UNAVAILABLE',
          HttpStatus.CONFLICT,
          'assentos',
        );
      }
      throw erro;
    }
  }

  async cancelarPorIngresso(
    ingressoId: number,
    usuarioId: number,
  ): Promise<number> {
    const resultado = await this.repositorioAtual()
      .createQueryBuilder()
      .update(IngressoAssento)
      .set({
        status: 'CANCELADO',
        updatedAt: new Date(),
        ultimoUsuarioId: usuarioId,
      })
      .where(
        'ingresso_id = :ingressoId AND status = :status',
        { ingressoId, status: 'VALIDO' },
      )
      .execute();

    return resultado.affected ?? 0;
  }

  private repositorioAtual(): Repository<IngressoAssento> {
    return (
      this.transacao.atual()?.getRepository(IngressoAssento) ??
      this.repositorio
    );
  }

  private ehViolacaoUnica(erro: unknown): boolean {
    if (!(erro instanceof QueryFailedError)) {
      return false;
    }
    const driverError = (
      erro as QueryFailedError & { driverError?: { code?: string } }
    ).driverError;
    return driverError?.code === '23505';
  }
}
