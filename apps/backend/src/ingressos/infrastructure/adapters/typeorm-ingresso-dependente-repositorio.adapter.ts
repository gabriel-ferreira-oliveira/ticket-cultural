import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { IngressoDependente } from '../../entities/ingresso-dependente.entity';
import {
  CriarIngressoDependenteInput,
  IngressoDependenteRepositorioPort,
} from '../../application/ports/ingresso-dependente-repositorio.port';

@Injectable()
export class TypeOrmIngressoDependenteRepositorioAdapter
  implements IngressoDependenteRepositorioPort
{
  constructor(
    @InjectRepository(IngressoDependente)
    private readonly repositorio: Repository<IngressoDependente>,
    private readonly transacao: TransacaoContext,
  ) {}

  async criar(
    dados: CriarIngressoDependenteInput,
  ): Promise<IngressoDependente> {
    const repositorio = this.repositorioAtual();
    const { usuarioId, ...resto } = dados;
    try {
      return await repositorio.save(
        repositorio.create({
          ...resto,
          grauParentesco: resto.grauParentesco ?? null,
          ultimoUsuarioId: usuarioId,
        }),
      );
    } catch (erro) {
      if (this.ehViolacaoUnica(erro)) {
        throw new BusinessException(
          'O dependente já está vinculado a este ingresso',
          'TICKET_DEPENDENT_INVALID',
          HttpStatus.CONFLICT,
          'dependenteId',
        );
      }
      throw erro;
    }
  }

  private repositorioAtual(): Repository<IngressoDependente> {
    return (
      this.transacao.atual()?.getRepository(IngressoDependente) ??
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
