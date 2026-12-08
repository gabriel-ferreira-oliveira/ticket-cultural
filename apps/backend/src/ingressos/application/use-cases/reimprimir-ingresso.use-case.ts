import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { ComprovanteIngressoDto } from '@repo/utils';
import { AUDITORIA_PORT } from '../../../common/audit/application/ports/auditoria.port';
import type { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TRANSACAO_PORT } from '../../../common/transaction/transacao.port';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import type { ReimprimirIngressoDto } from '../../dto/reimprimir-ingresso.dto';
import { EVENTO_PORT } from '../ports/evento.port';
import type { EventoPort } from '../ports/evento.port';
import { INGRESSO_REPOSITORIO_PORT } from '../ports/ingresso-repositorio.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import { RELOGIO_PORT } from '../ports/relogio.port';
import type { RelogioPort } from '../ports/relogio.port';
import { podeReimprimir } from '../services/regras-janela';
import { ObterComprovante } from './obter-comprovante.use-case';

@Injectable()
export class ReimprimirIngresso {
  constructor(
    @Inject(INGRESSO_REPOSITORIO_PORT)
    private readonly ingressos: IngressoRepositorioPort,
    @Inject(EVENTO_PORT)
    private readonly eventos: EventoPort,
    @Inject(RELOGIO_PORT)
    private readonly relogio: RelogioPort,
    @Inject(AUDITORIA_PORT)
    private readonly auditoria: AuditoriaPort,
    @Inject(TRANSACAO_PORT)
    private readonly transacao: TransacaoPort,
    private readonly obterComprovante: ObterComprovante,
  ) {}

  async executar(
    id: number,
    dto: ReimprimirIngressoDto,
    user: AuthenticatedUser | null,
  ): Promise<ComprovanteIngressoDto> {
    if (!user) {
      throw new BusinessException(
        'Não autenticado',
        'UNAUTHORIZED',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const ingresso = await this.ingressos.buscarComRelacoes(id);
    if (!ingresso) {
      throw new BusinessException(
        'Ingresso não encontrado',
        'TICKET_NOT_FOUND',
        HttpStatus.NOT_FOUND,
      );
    }

    if (ingresso.status !== 'VALIDO') {
      throw new BusinessException(
        'O ingresso já está cancelado',
        'TICKET_ALREADY_CANCELLED',
        HttpStatus.CONFLICT,
      );
    }

    if (!dto.motivo) {
      throw new BusinessException(
        'Selecione o motivo da reimpressão',
        'TICKET_REPRINT_REASON_REQUIRED',
        HttpStatus.BAD_REQUEST,
        'motivo',
      );
    }

    const evento = await this.eventos.buscar(ingresso.eventoId);
    if (!evento) {
      throw new BusinessException(
        'Evento não encontrado',
        'TICKET_EVENT_UNAVAILABLE',
        HttpStatus.NOT_FOUND,
      );
    }

    const agora = this.relogio.agora();
    if (!podeReimprimir(evento, agora)) {
      throw new BusinessException(
        'Não é possível reimprimir após o início do evento',
        'TICKET_OUTSIDE_REPRINT_WINDOW',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    await this.transacao.executar(async () => {
      const atualizado = await this.ingressos.incrementarVias(
        id,
        dto.version,
        user.id,
      );
      if (!atualizado) {
        throw new BusinessException(
          'O ingresso foi alterado por outro usuário. Recarregue e tente novamente.',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
      }

      await this.auditoria.registrar({
        usuarioId: user.id,
        acao: 'REIMPRIMIR_INGRESSO',
        recurso: 'ingressos',
        recursoId: String(id),
        valoresAnteriores: {
          viasImpressas: atualizado.viasImpressas - 1,
        },
        valoresNovos: {
          viasImpressas: atualizado.viasImpressas,
          motivo: dto.motivo,
          via: atualizado.viasImpressas,
        },
      });
    });

    return this.obterComprovante.executar(id);
  }
}
