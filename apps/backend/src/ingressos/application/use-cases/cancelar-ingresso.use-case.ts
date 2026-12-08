import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { AUDITORIA_PORT } from '../../../common/audit/application/ports/auditoria.port';
import type { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TRANSACAO_PORT } from '../../../common/transaction/transacao.port';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import type { CancelarIngressoDto } from '../../dto/cancelar-ingresso.dto';
import type { Ingresso } from '../../entities/ingresso.entity';
import { EVENTO_PORT } from '../ports/evento.port';
import type { EventoPort } from '../ports/evento.port';
import { INGRESSO_REPOSITORIO_PORT } from '../ports/ingresso-repositorio.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import { INGRESSO_ASSENTO_REPOSITORIO_PORT } from '../ports/ingresso-assento-repositorio.port';
import type { IngressoAssentoRepositorioPort } from '../ports/ingresso-assento-repositorio.port';
import { PERFIL_USUARIO_PORT } from '../ports/perfil-usuario.port';
import type { PerfilUsuarioPort } from '../ports/perfil-usuario.port';
import { RELOGIO_PORT } from '../ports/relogio.port';
import type { RelogioPort } from '../ports/relogio.port';
import { podeCancelarOuTrocar } from '../services/regras-janela';

@Injectable()
export class CancelarIngresso {
  constructor(
    @Inject(INGRESSO_REPOSITORIO_PORT)
    private readonly ingressos: IngressoRepositorioPort,
    @Inject(INGRESSO_ASSENTO_REPOSITORIO_PORT)
    private readonly ingressosAssentos: IngressoAssentoRepositorioPort,
    @Inject(EVENTO_PORT)
    private readonly eventos: EventoPort,
    @Inject(PERFIL_USUARIO_PORT)
    private readonly perfis: PerfilUsuarioPort,
    @Inject(RELOGIO_PORT)
    private readonly relogio: RelogioPort,
    @Inject(AUDITORIA_PORT)
    private readonly auditoria: AuditoriaPort,
    @Inject(TRANSACAO_PORT)
    private readonly transacao: TransacaoPort,
    private readonly publicador: PublicadorDeMapa,
  ) {}

  async executar(
    id: number,
    dto: CancelarIngressoDto,
    user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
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

    const motivo = dto.motivo?.trim();
    if (!motivo) {
      throw new BusinessException(
        'Informe o motivo do cancelamento',
        'TICKET_CANCEL_REASON_REQUIRED',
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

    const perfil = await this.perfis.obterPerfil(user.id);
    if (perfil === null) {
      throw new BusinessException(
        'Perfil de usuário não encontrado',
        'FORBIDDEN',
        HttpStatus.FORBIDDEN,
      );
    }

    const agora = this.relogio.agora();
    if (!podeCancelarOuTrocar(evento, perfil, agora)) {
      throw new BusinessException(
        'Não é possível cancelar o ingresso fora do período permitido para o seu perfil',
        'TICKET_OUTSIDE_CANCEL_WINDOW',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const cancelado = await this.transacao.executar(async () => {
      const atualizado = await this.ingressos.cancelar(id, dto.version, {
        motivo,
        usuarioId: user.id,
        agora,
      });
      if (!atualizado) {
        throw new BusinessException(
          'O ingresso foi alterado por outro usuário. Recarregue e tente novamente.',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
      }

      await this.ingressosAssentos.cancelarPorIngresso(id, user.id);
      await this.auditoria.registrar({
        usuarioId: user.id,
        acao: 'CANCELAR_INGRESSO',
        recurso: 'ingressos',
        recursoId: String(id),
        valoresAnteriores: { status: 'VALIDO' },
        valoresNovos: { status: 'CANCELADO', motivo },
      });

      return atualizado;
    });

    this.publicador.publicar();
    return cancelado;
  }
}
