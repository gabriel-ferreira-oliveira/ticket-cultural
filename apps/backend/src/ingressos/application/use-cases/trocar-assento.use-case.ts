import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  INGRESSO_LIMITE_ASSENTOS,
  INGRESSO_MAX_DEPENDENTES,
  type TipoAssento,
} from '@repo/utils';
import { AUDITORIA_PORT } from '../../../common/audit/application/ports/auditoria.port';
import type { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { TRANSACAO_PORT } from '../../../common/transaction/transacao.port';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import { ASSENTO_EMISSAO_PORT } from '../../../assentos/application/ports/assento-emissao.port';
import type {
  AssentoEmissaoPort,
  AssentoEmissaoRegistro,
} from '../../../assentos/application/ports/assento-emissao.port';
import type { TrocarAssentoDto } from '../../dto/trocar-assento.dto';
import type { Ingresso } from '../../entities/ingresso.entity';
import { EVENTO_PORT } from '../ports/evento.port';
import type { EventoPort } from '../ports/evento.port';
import { ESPECTADOR_PORT } from '../ports/espectador.port';
import type {
  DependenteResumo,
  EspectadorPort,
  EspectadorResumo,
  NecessidadeOperacional,
} from '../ports/espectador.port';
import { INGRESSO_REPOSITORIO_PORT } from '../ports/ingresso-repositorio.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import { INGRESSO_ASSENTO_REPOSITORIO_PORT } from '../ports/ingresso-assento-repositorio.port';
import type { IngressoAssentoRepositorioPort } from '../ports/ingresso-assento-repositorio.port';
import { INGRESSO_DEPENDENTE_REPOSITORIO_PORT } from '../ports/ingresso-dependente-repositorio.port';
import type { IngressoDependenteRepositorioPort } from '../ports/ingresso-dependente-repositorio.port';
import { NUMERACAO_INGRESSO_PORT } from '../ports/numeracao-ingresso.port';
import type { NumeracaoIngressoPort } from '../ports/numeracao-ingresso.port';
import { PERFIL_USUARIO_PORT } from '../ports/perfil-usuario.port';
import type { PerfilUsuarioPort } from '../ports/perfil-usuario.port';
import { RELOGIO_PORT } from '../ports/relogio.port';
import type { RelogioPort } from '../ports/relogio.port';
import { podeCancelarOuTrocar } from '../services/regras-janela';

interface GrupoTroca {
  dependentes: DependenteResumo[];
  dependentesPorId: Map<number, DependenteResumo>;
}

@Injectable()
export class TrocarAssento {
  constructor(
    @Inject(INGRESSO_REPOSITORIO_PORT)
    private readonly ingressos: IngressoRepositorioPort,
    @Inject(INGRESSO_ASSENTO_REPOSITORIO_PORT)
    private readonly ingressosAssentos: IngressoAssentoRepositorioPort,
    @Inject(INGRESSO_DEPENDENTE_REPOSITORIO_PORT)
    private readonly ingressosDependentes: IngressoDependenteRepositorioPort,
    @Inject(ASSENTO_EMISSAO_PORT)
    private readonly assentos: AssentoEmissaoPort,
    @Inject(ESPECTADOR_PORT)
    private readonly espectadores: EspectadorPort,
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
    @Inject(NUMERACAO_INGRESSO_PORT)
    private readonly numeracao: NumeracaoIngressoPort,
    private readonly transacaoContext: TransacaoContext,
    private readonly publicador: PublicadorDeMapa,
  ) {}

  async executar(
    id: number,
    dto: TrocarAssentoDto,
    user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    if (!user) {
      throw new BusinessException(
        'Não autenticado',
        'UNAUTHORIZED',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const agora = this.relogio.agora();
    const antigo = await this.ingressos.buscarComRelacoes(id);
    if (!antigo) {
      throw new BusinessException(
        'Ingresso não encontrado',
        'TICKET_NOT_FOUND',
        HttpStatus.NOT_FOUND,
      );
    }

    if (antigo.status !== 'VALIDO') {
      throw new BusinessException(
        'Ingresso inválido para troca',
        'TICKET_ALREADY_CANCELLED',
        HttpStatus.CONFLICT,
      );
    }

    const evento = await this.eventos.buscar(antigo.eventoId);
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

    if (!podeCancelarOuTrocar(evento, perfil, agora)) {
      throw new BusinessException(
        'Não é possível trocar assentos fora do período permitido para o seu perfil',
        'TICKET_OUTSIDE_EXCHANGE_WINDOW',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const espectador = await this.espectadores.buscarPorId(antigo.espectadorId);
    if (!espectador || !espectador.ativo) {
      throw new BusinessException(
        'Espectador não encontrado ou inativo',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.NOT_FOUND,
        'espectadorId',
      );
    }

    const grupo = this.validarTroca(dto, antigo, espectador, agora);
    const novosAssentoIds = dto.assentos.map((item) => item.assentoId);

    const novoId = await this.transacao.executar(async () => {
      await this.configurarTrava();

      const assentos = await this.assentos.carregarParaEmissao(
        evento.id,
        novosAssentoIds,
      );
      this.validarAssentos(dto, assentos, espectador, grupo.dependentesPorId);

      const cancelado = await this.ingressos.cancelar(id, dto.version, {
        motivo: 'Troca de assento',
        usuarioId: user.id,
        agora,
      });
      if (!cancelado) {
        throw new BusinessException(
          'O ingresso foi alterado por outro usuário. Recarregue e tente novamente.',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
      }

      await this.ingressosAssentos.cancelarPorIngresso(id, user.id);

      const numero = await this.numeracao.proximoNumero(agora.getFullYear());
      const novo = await this.ingressos.criar({
        eventoId: antigo.eventoId,
        eventoTitulo: antigo.eventoTitulo,
        eventoInicio: antigo.eventoInicio,
        eventoFim: antigo.eventoFim,
        espectadorId: espectador.id,
        titularNome: espectador.nome,
        titularCpf: espectador.cpf.replace(/\D/g, ''),
        numero,
        status: 'VALIDO',
        emitidoEm: agora,
        usuarioEmissorId: user.id,
        viasImpressas: 1,
        ingressoOrigemId: id,
      });

      const vinculos = new Map<number, number>();
      for (const dependente of grupo.dependentes) {
        const vinculo = await this.ingressosDependentes.criar({
          ingressoId: novo.id,
          dependenteId: dependente.id,
          dependenteNome: dependente.nome,
          grauParentesco: dependente.grauParentesco,
          usuarioId: user.id,
        });
        vinculos.set(dependente.id, vinculo.id);
      }

      const assentoPorId = new Map(
        assentos.map((assento) => [assento.id, assento]),
      );
      for (const item of dto.assentos) {
        const assento = assentoPorId.get(item.assentoId);
        if (!assento) {
          continue;
        }
        await this.ingressosAssentos.criar({
          ingressoId: novo.id,
          eventoId: antigo.eventoId,
          assentoId: assento.id,
          assentoIdentificacao: `${assento.fila}${assento.numero}`,
          assentoTipo: assento.tipo,
          ingressoDependenteId:
            item.dependenteId != null
              ? (vinculos.get(Number(item.dependenteId)) ?? null)
              : null,
          status: 'VALIDO',
          usuarioId: user.id,
        });
      }

      await this.auditoria.registrar({
        usuarioId: user.id,
        acao: 'TROCAR_ASSENTO',
        recurso: 'ingressos',
        recursoId: String(novo.id),
        valoresAnteriores: {
          ingressoId: id,
          assentoIds: antigo.assentos.map((assento) => assento.assentoId),
        },
        valoresNovos: {
          novoIngressoId: novo.id,
          assentoIds: novosAssentoIds,
        },
      });

      return novo.id;
    });

    this.publicador.publicar();

    const novo = await this.ingressos.buscarComRelacoes(novoId);
    if (!novo) {
      throw new BusinessException(
        'Ingresso não encontrado após a troca',
        'TICKET_NOT_FOUND',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return novo;
  }

  private validarTroca(
    dto: TrocarAssentoDto,
    antigo: Ingresso,
    espectador: EspectadorResumo,
    agora: Date,
  ): GrupoTroca {
    if (
      dto.assentos.length < 1 ||
      dto.assentos.length > INGRESSO_LIMITE_ASSENTOS
    ) {
      throw new BusinessException(
        `A reserva deve ter entre 1 e ${INGRESSO_LIMITE_ASSENTOS} assentos`,
        'TICKET_SEAT_LIMIT',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    const assentoIds = dto.assentos.map((item) => item.assentoId);
    if (new Set(assentoIds).size !== assentoIds.length) {
      throw new BusinessException(
        'Há assentos duplicados na reserva',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    const assentosTitular = dto.assentos.filter(
      (item) => item.dependenteId === null || item.dependenteId === undefined,
    );
    if (assentosTitular.length !== 1) {
      throw new BusinessException(
        'O titular deve ocupar exatamente um assento',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    const dependenteIds = dto.assentos
      .filter((item) => item.dependenteId != null)
      .map((item) => Number(item.dependenteId));
    if (new Set(dependenteIds).size !== dependenteIds.length) {
      throw new BusinessException(
        'Cada dependente deve ocupar exatamente um assento',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    if (dependenteIds.length > INGRESSO_MAX_DEPENDENTES) {
      throw new BusinessException(
        `O titular pode ter no máximo ${INGRESSO_MAX_DEPENDENTES} dependentes`,
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    if (dto.assentos.length !== 1 + dependenteIds.length) {
      throw new BusinessException(
        'A quantidade de assentos não corresponde ao titular e dependentes',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    const dependentesAntigos = antigo.dependentes.map(
      (dependente) => dependente.dependenteId,
    );
    const mesmoGrupo =
      dependentesAntigos.length === dependenteIds.length &&
      dependentesAntigos.every((id) => dependenteIds.includes(id));
    if (!mesmoGrupo || dto.assentos.length !== antigo.assentos.length) {
      throw new BusinessException(
        'A troca deve abranger o ingresso inteiro, mantendo o titular e os dependentes',
        'TICKET_DEPENDENT_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'assentos',
      );
    }

    const dependentesPorId = new Map(
      espectador.dependentes.map((dependente) => [dependente.id, dependente]),
    );
    const dependentes: DependenteResumo[] = [];
    for (const dependenteId of dependenteIds) {
      const dependente = dependentesPorId.get(dependenteId);
      if (!dependente) {
        throw new BusinessException(
          'Dependente não pertence ao titular informado',
          'TICKET_DEPENDENT_INVALID',
          HttpStatus.UNPROCESSABLE_ENTITY,
          'dependenteId',
        );
      }
      if (!this.ehMenorDeIdade(dependente.dataNascimento, agora)) {
        throw new BusinessException(
          'Apenas menores de 18 anos podem ser dependentes',
          'TICKET_DEPENDENT_INVALID',
          HttpStatus.UNPROCESSABLE_ENTITY,
          'dataNascimento',
        );
      }
      dependentes.push(dependente);
    }

    return { dependentes, dependentesPorId };
  }

  private validarAssentos(
    dto: TrocarAssentoDto,
    assentos: AssentoEmissaoRegistro[],
    espectador: EspectadorResumo,
    dependentesPorId: Map<number, DependenteResumo>,
  ): void {
    if (assentos.length !== dto.assentos.length) {
      throw new BusinessException(
        'Um ou mais assentos não foram encontrados',
        'TICKET_EXCHANGE_SEAT_UNAVAILABLE',
        HttpStatus.CONFLICT,
        'assentos',
      );
    }

    const assentoPorId = new Map(
      assentos.map((assento) => [assento.id, assento]),
    );
    for (const item of dto.assentos) {
      const assento = assentoPorId.get(item.assentoId);
      if (!assento) {
        throw new BusinessException(
          'Um ou mais assentos não foram encontrados',
          'TICKET_EXCHANGE_SEAT_UNAVAILABLE',
          HttpStatus.CONFLICT,
          'assentos',
        );
      }

      if (assento.bloqueado) {
        throw new BusinessException(
          `O assento ${assento.fila}${assento.numero} está bloqueado`,
          'TICKET_SEAT_BLOCKED',
          HttpStatus.CONFLICT,
          'assentos',
        );
      }

      if (assento.ocupado) {
        throw new BusinessException(
          `O assento ${assento.fila}${assento.numero} já está ocupado`,
          'TICKET_EXCHANGE_SEAT_UNAVAILABLE',
          HttpStatus.CONFLICT,
          'assentos',
        );
      }

      const pessoa: EspectadorResumo | DependenteResumo | undefined =
        item.dependenteId != null
          ? dependentesPorId.get(Number(item.dependenteId))
          : espectador;
      if (!pessoa) {
        throw new BusinessException(
          'Dependente não encontrado para o assento',
          'TICKET_DEPENDENT_INVALID',
          HttpStatus.UNPROCESSABLE_ENTITY,
          'assentos',
        );
      }

      if (!this.elegivel(assento.tipo, pessoa.necessidade)) {
        throw new BusinessException(
          `O assento ${assento.fila}${assento.numero} não é compatível com a necessidade do espectador`,
          'TICKET_SEAT_TYPE_INCOMPATIBLE',
          HttpStatus.UNPROCESSABLE_ENTITY,
          'assentos',
        );
      }
    }
  }

  private elegivel(
    tipo: TipoAssento,
    necessidade: NecessidadeOperacional | null,
  ): boolean {
    if (tipo === 'DUPLO') {
      return necessidade === 'OBESIDADE' || necessidade === 'FISICA';
    }
    if (tipo === 'CADEIRANTE') {
      return necessidade === 'CADEIRANTE' || necessidade === 'FISICA';
    }
    return true;
  }

  private ehMenorDeIdade(dataNascimento: Date, agora: Date): boolean {
    if (dataNascimento.getTime() > agora.getTime()) {
      return false;
    }
    const dezoitoAnos = new Date(dataNascimento);
    dezoitoAnos.setFullYear(dezoitoAnos.getFullYear() + 18);
    return dezoitoAnos.getTime() > agora.getTime();
  }

  private async configurarTrava(): Promise<void> {
    const manager = this.transacaoContext.atual();
    if (manager && manager.connection.options.type === 'postgres') {
      await manager.query(`SET LOCAL lock_timeout = '3s'`);
    }
  }
}
