import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { IngressoDependente } from '../../entities/ingresso-dependente.entity';
import { Ingresso } from '../../entities/ingresso.entity';
import {
  CancelarIngressoInput,
  CriarIngressoInput,
  IngressoRepositorioPort,
} from '../../application/ports/ingresso-repositorio.port';

@Injectable()
export class TypeOrmIngressoRepositorioAdapter
  implements IngressoRepositorioPort
{
  constructor(
    @InjectRepository(Ingresso)
    private readonly repositorio: Repository<Ingresso>,
    private readonly transacao: TransacaoContext,
  ) {}

  async criar(dados: CriarIngressoInput): Promise<Ingresso> {
    const repositorio = this.repositorioAtual();
    try {
      return await repositorio.save(
        repositorio.create({
          ...dados,
          ultimoUsuarioId: dados.usuarioEmissorId,
        }),
      );
    } catch (erro) {
      if (this.ehViolacaoUnica(erro)) {
        const constraint = this.constraintDoErro(erro);
        if (constraint?.includes('UQ_ingressos_numero')) {
          throw new BusinessException(
            'Não foi possível gerar o número do ingresso',
            'TICKET_NUMBER_NOT_GENERATED',
            HttpStatus.CONFLICT,
          );
        }
        throw new BusinessException(
          'O titular já possui um ingresso válido neste evento',
          'TICKET_TITULAR_ALREADY_HAS_TICKET',
          HttpStatus.CONFLICT,
          'espectadorId',
        );
      }
      throw erro;
    }
  }

  buscarPorId(id: number): Promise<Ingresso | null> {
    return this.repositorioAtual().findOne({ where: { id } });
  }

  buscarComRelacoes(id: number): Promise<Ingresso | null> {
    return this.repositorioAtual().findOne({
      where: { id },
      relations: ['assentos', 'dependentes'],
    });
  }

  buscarValidoPorTitular(
    eventoId: string,
    espectadorId: number,
  ): Promise<Ingresso | null> {
    return this.repositorioAtual().findOne({
      where: { eventoId, espectadorId, status: 'VALIDO' },
    });
  }

  async buscarDependentesEmIngressosValidos(
    eventoId: string,
    dependenteIds: number[],
  ): Promise<number[]> {
    if (dependenteIds.length === 0) {
      return [];
    }

    const linhas = await this.repositorioAtual()
      .createQueryBuilder('ingresso')
      .innerJoin(
        IngressoDependente,
        'dependente',
        'dependente.ingresso_id = ingresso.id',
      )
      .where('ingresso.evento_id = :eventoId', { eventoId })
      .andWhere('ingresso.status = :status', { status: 'VALIDO' })
      .andWhere('dependente.dependente_id IN (:...dependenteIds)', {
        dependenteIds,
      })
      .select('dependente.dependente_id', 'dependenteId')
      .distinct(true)
      .getRawMany<{ dependenteId: number }>();

    return linhas.map((linha) => Number(linha.dependenteId));
  }

  async cancelar(
    id: number,
    versao: number,
    dados: CancelarIngressoInput,
  ): Promise<Ingresso | null> {
    const resultado = await this.repositorioAtual()
      .createQueryBuilder()
      .update(Ingresso)
      .set({
        status: 'CANCELADO',
        canceladoEm: dados.agora,
        usuarioCancelamentoId: dados.usuarioId,
        motivoCancelamento: dados.motivo,
        updatedAt: dados.agora,
        ultimoUsuarioId: dados.usuarioId,
        version: () => '"version" + 1',
      })
      .where(
        'id = :id AND version = :versao AND status = :status',
        { id, versao, status: 'VALIDO' },
      )
      .execute();

    if (!resultado.affected) {
      return null;
    }

    return this.buscarComRelacoes(id);
  }

  async incrementarVias(
    id: number,
    versao: number,
    usuarioId: number,
  ): Promise<Ingresso | null> {
    const agora = new Date();
    const resultado = await this.repositorioAtual()
      .createQueryBuilder()
      .update(Ingresso)
      .set({
        viasImpressas: () => '"vias_impressas" + 1',
        updatedAt: agora,
        ultimoUsuarioId: usuarioId,
        version: () => '"version" + 1',
      })
      .where(
        'id = :id AND version = :versao AND status = :status',
        { id, versao, status: 'VALIDO' },
      )
      .execute();

    if (!resultado.affected) {
      return null;
    }

    return this.buscarComRelacoes(id);
  }

  private repositorioAtual(): Repository<Ingresso> {
    return (
      this.transacao.atual()?.getRepository(Ingresso) ?? this.repositorio
    );
  }

  private ehViolacaoUnica(erro: unknown): boolean {
    if (!(erro instanceof QueryFailedError)) {
      return false;
    }
    return this.driverError(erro)?.code === '23505';
  }

  private constraintDoErro(erro: unknown): string | undefined {
    if (!(erro instanceof QueryFailedError)) {
      return undefined;
    }
    return this.driverError(erro)?.constraint;
  }

  private driverError(
    erro: QueryFailedError,
  ): { code?: string; constraint?: string } | undefined {
    return (
      erro as QueryFailedError & {
        driverError?: { code?: string; constraint?: string };
      }
    ).driverError;
  }
}
