import { AlterarAssentoDto } from '@repo/utils';
import { AssentoJaCadastradoError } from '../../domain/errors/assento-ja-cadastrado.error';
import { AssentoNaoEncontradoError } from '../../domain/errors/assento-nao-encontrado.error';
import { AssentoTemIngressoError } from '../../domain/errors/assento-tem-ingresso.error';
import { VersaoAssentoConflitanteError } from '../../domain/errors/versao-assento-conflitante.error';
import { IdentificacaoAssento } from '../../domain/identificacao-assento';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';

export class AlterarAssento {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly ingressos: IngressoConsultaPort,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async executar(
    id: string,
    dto: AlterarAssentoDto,
    usuarioId: string | null,
  ): Promise<AssentoRegistro> {
    const existente = await this.assentos.buscarPorId(id);
    if (!existente) {
      throw new AssentoNaoEncontradoError();
    }

    if (dto.version !== existente.version) {
      throw new VersaoAssentoConflitanteError();
    }

    const novaIdentificacao = dto.identificacao
      ? IdentificacaoAssento.criar(dto.identificacao)
      : null;

    if (
      novaIdentificacao &&
      (novaIdentificacao.fila !== existente.fila ||
        novaIdentificacao.numero !== existente.numero)
    ) {
      await this.validarAlteracaoIdentificacao(id, novaIdentificacao);
    }

    if (dto.tipo && dto.tipo !== existente.tipo) {
      const futuros = await this.ingressos.buscarAssentosComIngressoFuturo([
        id,
      ]);
      if (futuros.has(id)) {
        throw new AssentoTemIngressoError(
          'Não é possível alterar o tipo: o assento tem ingresso para evento futuro',
        );
      }
    }

    const atualizado = await this.assentos.atualizar(id, {
      ...(novaIdentificacao
        ? {
            fila: novaIdentificacao.fila,
            numero: novaIdentificacao.numero,
          }
        : {}),
      ...(dto.tipo ? { tipo: dto.tipo } : {}),
      ...(dto.preferencial !== undefined
        ? { preferencial: dto.preferencial }
        : {}),
      version: dto.version,
      ultimoUsuarioId: usuarioId,
    });

    if (!atualizado) {
      throw new VersaoAssentoConflitanteError();
    }

    await this.auditoria.registrar({
      usuarioId,
      acao: 'ALTERAR',
      recurso: 'assento',
      recursoId: atualizado.id,
      valoresAnteriores: this.valores(existente),
      valoresNovos: this.valores(atualizado),
    });

    return atualizado;
  }

  private async validarAlteracaoIdentificacao(
    id: string,
    identificacao: IdentificacaoAssento,
  ): Promise<void> {
    const comIngresso = await this.ingressos.buscarAssentosComIngresso([id]);
    if (comIngresso.has(id)) {
      throw new AssentoTemIngressoError(
        'Não é possível alterar a identificação: o assento tem ingresso vinculado',
      );
    }

    const duplicado = await this.assentos.buscarPorIdentificacao(
      identificacao.fila,
      identificacao.numero,
    );
    if (duplicado && duplicado.id !== id) {
      throw new AssentoJaCadastradoError(identificacao.valor);
    }
  }

  private valores(assento: AssentoRegistro): Record<string, unknown> {
    return {
      fila: assento.fila,
      numero: assento.numero,
      tipo: assento.tipo,
      preferencial: assento.preferencial,
    };
  }
}
