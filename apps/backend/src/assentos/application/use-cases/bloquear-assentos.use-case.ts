import type { CriarBloqueioDto } from '@repo/utils';
import { AssentoNaoEncontradoError } from '../../domain/errors/assento-nao-encontrado.error';
import { BloqueioComIngressoError } from '../../domain/errors/bloqueio-com-ingresso.error';
import { BloqueioEscopoInvalidoError } from '../../domain/errors/bloqueio-escopo-invalido.error';
import { BloqueioJaExisteError } from '../../domain/errors/bloqueio-ja-existe.error';
import { EventoInvalidoError } from '../../domain/errors/evento-invalido.error';
import { AssentoRepositorioPort } from '../ports/assento-repositorio.port';
import {
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
} from '../ports/bloqueio-assento-repositorio.port';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { TransacaoPort } from '../../../common/transaction/transacao.port';
import { EventoConsultaPort } from '../ports/evento-consulta.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';
import { RelogioPort } from '../ports/relogio.port';

export class BloquearAssentos {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    private readonly eventos: EventoConsultaPort,
    private readonly ingressos: IngressoConsultaPort,
    private readonly relogio: RelogioPort,
    private readonly auditoria: AuditoriaPort,
    private readonly transacao: TransacaoPort,
  ) {}

  executar(
    dto: CriarBloqueioDto,
    usuarioId: string,
  ): Promise<BloqueioRegistro[]> {
    return this.transacao.executar(() =>
      this.executarEmTransacao(dto, usuarioId),
    );
  }

  private async executarEmTransacao(
    dto: CriarBloqueioDto,
    usuarioId: string,
  ): Promise<BloqueioRegistro[]> {
    const assentoIds = Array.from(new Set(dto.assentoIds));
    const eventoId =
      dto.abrangencia === 'EVENTO' ? (dto.eventoId ?? null) : null;

    if (assentoIds.length === 0) {
      throw new BloqueioEscopoInvalidoError(
        'Selecione ao menos um assento para bloquear',
      );
    }

    if (dto.abrangencia === 'EVENTO' && !eventoId) {
      throw new BloqueioEscopoInvalidoError('Selecione o evento do bloqueio');
    }

    if (dto.abrangencia === 'TODOS' && dto.motivo === 'RESERVA') {
      throw new BloqueioEscopoInvalidoError(
        'Bloqueio por reserva exige um evento específico',
      );
    }

    if (eventoId) {
      const evento = await this.eventos.buscarEvento(eventoId);
      if (!evento || evento.inicio <= this.relogio.agora()) {
        throw new EventoInvalidoError();
      }
    }

    await this.validarAssentos(assentoIds);
    await this.validarIngressos(assentoIds, eventoId);
    await this.validarSobreposicao(assentoIds, eventoId);

    const criados = await this.bloqueios.criarEmLote(
      assentoIds.map((assentoId) => ({
        assentoId,
        eventoId,
        motivo: dto.motivo,
        abrangencia: dto.abrangencia,
        observacao: dto.observacao ?? null,
        usuarioId,
        bloqueadoEm: this.relogio.agora(),
      })),
    );

    for (const bloqueio of criados) {
      await this.auditoria.registrar({
        usuarioId,
        acao: 'BLOQUEAR',
        recurso: 'bloqueio',
        recursoId: bloqueio.id,
        valoresNovos: this.valores(bloqueio),
      });
    }

    return criados;
  }

  private async validarAssentos(assentoIds: string[]): Promise<void> {
    const encontrados = await this.assentos.carregarParaBloqueio(assentoIds);
    if (encontrados.length !== assentoIds.length) {
      throw new AssentoNaoEncontradoError();
    }
  }

  private async validarIngressos(
    assentoIds: string[],
    eventoId: string | null,
  ): Promise<void> {
    const comIngresso =
      await this.ingressos.buscarAssentosComIngressoValidoNoEscopo(
        assentoIds,
        eventoId,
      );
    if (comIngresso.size > 0) {
      throw new BloqueioComIngressoError(Array.from(comIngresso));
    }
  }

  private async validarSobreposicao(
    assentoIds: string[],
    eventoId: string | null,
  ): Promise<void> {
    const ativos = await this.bloqueios.listarAtivosPorAssentoIds(assentoIds);
    const conflitos = ativos
      .filter(
        (bloqueio) =>
          bloqueio.eventoId === null ||
          eventoId === null ||
          bloqueio.eventoId === eventoId,
      )
      .map((bloqueio) => bloqueio.assentoId);

    if (conflitos.length > 0) {
      throw new BloqueioJaExisteError(Array.from(new Set(conflitos)));
    }
  }

  private valores(bloqueio: BloqueioRegistro): Record<string, unknown> {
    return {
      assentoId: bloqueio.assentoId,
      eventoId: bloqueio.eventoId,
      motivo: bloqueio.motivo,
      abrangencia: bloqueio.abrangencia,
      observacao: bloqueio.observacao,
    };
  }
}
