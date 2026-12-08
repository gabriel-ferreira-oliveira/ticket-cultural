import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { mascararCpfUltimos3, type ComprovanteIngressoDto } from '@repo/utils';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { INGRESSO_REPOSITORIO_PORT } from '../ports/ingresso-repositorio.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';

@Injectable()
export class ObterComprovante {
  constructor(
    @Inject(INGRESSO_REPOSITORIO_PORT)
    private readonly ingressos: IngressoRepositorioPort,
  ) {}

  async executar(id: number): Promise<ComprovanteIngressoDto> {
    const ingresso = await this.ingressos.buscarComRelacoes(id);
    if (!ingresso) {
      throw new BusinessException(
        'Ingresso não encontrado',
        'TICKET_NOT_FOUND',
        HttpStatus.NOT_FOUND,
      );
    }

    const dependentesPorId = new Map(
      ingresso.dependentes.map((dependente) => [
        dependente.id,
        dependente.dependenteNome,
      ]),
    );

    const assentos = [...ingresso.assentos]
      .sort((a, b) =>
        a.assentoIdentificacao.localeCompare(b.assentoIdentificacao),
      )
      .map((assento) => ({
        identificacao: assento.assentoIdentificacao,
        dependenteNome:
          assento.ingressoDependenteId != null
            ? (dependentesPorId.get(assento.ingressoDependenteId) ?? null)
            : null,
      }));

    return {
      numero: ingresso.numero,
      titularNome: ingresso.titularNome,
      titularCpfMascarado: mascararCpfUltimos3(ingresso.titularCpf),
      eventoTitulo: ingresso.eventoTitulo,
      eventoInicio: ingresso.eventoInicio.toISOString(),
      assentos,
      dependentes: ingresso.dependentes.map(
        (dependente) => dependente.dependenteNome,
      ),
      viasImpressas: ingresso.viasImpressas,
      emitidoEm: ingresso.emitidoEm.toISOString(),
      substituiViaAnterior:
        ingresso.viasImpressas > 1 || ingresso.ingressoOrigemId != null,
      status: ingresso.status,
    };
  }
}
