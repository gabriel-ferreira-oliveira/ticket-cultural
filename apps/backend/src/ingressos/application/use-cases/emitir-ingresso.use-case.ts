import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { TipoAssento } from '@repo/utils';
import {
  INGRESSO_LIMITE_ASSENTOS,
  INGRESSO_MAX_DEPENDENTES,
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
import type { EmitirIngressoDto } from '../../dto/emitir-ingresso.dto';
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
import { RELOGIO_PORT } from '../ports/relogio.port';
import type { RelogioPort } from '../ports/relogio.port';
import { estaNaJanelaEmissao } from '../services/regras-janela';

interface GrupoValidado {
  dependentes: DependenteResumo[];
  dependentesPorId: Map<number, DependenteResumo>;
  dependenteIds: number[];
}

@Injectable()
export class EmitirIngresso {
  constructor(
    @Inject(EVENTO_PORT)
    private readonly eventos: EventoPort,
    @Inject(ESPECTADOR_PORT)
    private readonly espectadores: EspectadorPort,
    @Inject(ASSENTO_EMISSAO_PORT)
    private readonly assentos: AssentoEmissaoPort,
    @Inject(INGRESSO_REPOSITORIO_PORT)
    private readonly ingressos: IngressoRepositorioPort,
    @Inject(INGRESSO_ASSENTO_REPOSITORIO_PORT)
    private readonly ingressosAssentos: IngressoAssentoRepositorioPort,
    @Inject(INGRESSO_DEPENDENTE_REPOSITORIO_PORT)
    private readonly ingressosDependentes: IngressoDependenteRepositorioPort,
    @Inject(NUMERACAO_INGRESSO_PORT)
    private readonly numeracao: NumeracaoIngressoPort,
    @Inject(RELOGIO_PORT)
    private readonly relogio: RelogioPort,
    @Inject(AUDITORIA_PORT)
    private readonly auditoria: AuditoriaPort,
    @Inject(TRANSACAO_PORT)
    private readonly transacao: TransacaoPort,
    private readonly transacaoContext: TransacaoContext,
    private readonly publicador: PublicadorDeMapa,
  ) {}

  async executar(
    dto: EmitirIngressoDto,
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
    const evento = await this.eventos.buscar(dto.eventoId);
    if (!evento) {
      throw new BusinessException(
        'Evento não encontrado',
        'TICKET_EVENT_UNAVAILABLE',
        HttpStatus.NOT_FOUND,
      );
    }

    if (!estaNaJanelaEmissao(evento, agora)) {
      throw new BusinessException(
        'A emissão está fora da janela permitida para este evento',
        'TICKET_OUTSIDE_EMISSION_WINDOW',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const espectador = await this.espectadores.buscarPorId(dto.espectadorId);
    if (!espectador) {
      throw new BusinessException(
        'Espectador não encontrado',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.NOT_FOUND,
        'espectadorId',
      );
    }

    if (!espectador.ativo) {
      throw new BusinessException(
        'Espectador inativo não pode emitir ingresso',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'espectadorId',
      );
    }

    const grupo = this.validarGrupo(dto, espectador, agora);
    const assentoIds = dto.assentos.map((item) => item.assentoId);

    const ingressoId = await this.transacao.executar(async () => {
      await this.configurarTrava();

      const assentos = await this.assentos.carregarParaEmissao(
        evento.id,
        assentoIds,
      );
      this.validarAssentos(
        dto,
        assentos,
        espectador,
        grupo.dependentesPorId,
      );

      const titularExistente =
        await this.ingressos.buscarValidoPorTitular(
          evento.id,
          espectador.id,
        );
      if (titularExistente) {
        throw new BusinessException(
          'O titular já possui um ingresso válido neste evento',
          'TICKET_TITULAR_ALREADY_HAS_TICKET',
          HttpStatus.CONFLICT,
          'espectadorId',
        );
      }

      const conflitosDependentes =
        await this.ingressos.buscarDependentesEmIngressosValidos(
          evento.id,
          grupo.dependenteIds,
        );
      if (conflitosDependentes.length > 0) {
        throw new BusinessException(
          'Um ou mais dependentes já possuem ingresso válido neste evento',
          'TICKET_DEPENDENT_ALREADY_HAS_TICKET',
          HttpStatus.CONFLICT,
          'assentos',
        );
      }

      const numero = await this.numeracao.proximoNumero(
        agora.getFullYear(),
      );
      const ingresso = await this.ingressos.criar({
        eventoId: evento.id,
        eventoTitulo: evento.titulo,
        eventoInicio: evento.inicio,
        eventoFim: evento.fim,
        espectadorId: espectador.id,
        titularNome: espectador.nome,
        titularCpf: espectador.cpf.replace(/\D/g, ''),
        numero,
        status: 'VALIDO',
        emitidoEm: agora,
        usuarioEmissorId: user.id,
        viasImpressas: 1,
        ingressoOrigemId: null,
      });

      const vinculos = new Map<number, number>();
      for (const dependente of grupo.dependentes) {
        const vinculo = await this.ingressosDependentes.criar({
          ingressoId: ingresso.id,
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
          ingressoId: ingresso.id,
          eventoId: evento.id,
          assentoId: assento.id,
          assentoIdentificacao: `${assento.fila}${assento.numero}`,
          assentoTipo: assento.tipo,
          ingressoDependenteId:
            item.dependenteId != null
              ? vinculos.get(item.dependenteId) ?? null
              : null,
          status: 'VALIDO',
          usuarioId: user.id,
        });
      }

      await this.auditoria.registrar({
        usuarioId: user.id,
        acao: 'EMITIR_INGRESSO',
        recurso: 'ingressos',
        recursoId: String(ingresso.id),
        valoresNovos: {
          numero,
          eventoId: evento.id,
          espectadorId: espectador.id,
          assentoIds,
          dependenteIds: grupo.dependenteIds,
        },
      });

      return ingresso.id;
    });

    this.publicador.publicar();

    const ingresso = await this.ingressos.buscarComRelacoes(ingressoId);
    if (!ingresso) {
      throw new BusinessException(
        'Ingresso não encontrado após a emissão',
        'TICKET_NOT_FOUND',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return ingresso;
  }

  private validarGrupo(
    dto: EmitirIngressoDto,
    espectador: EspectadorResumo,
    agora: Date,
  ): GrupoValidado {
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

    const dependentesPorId = new Map(
      espectador.dependentes.map((dependente) => [
        dependente.id,
        dependente,
      ]),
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

    return {
      dependentes,
      dependentesPorId,
      dependenteIds,
    };
  }

  private validarAssentos(
    dto: EmitirIngressoDto,
    assentos: AssentoEmissaoRegistro[],
    espectador: EspectadorResumo,
    dependentesPorId: Map<number, DependenteResumo>,
  ): void {
    if (assentos.length !== dto.assentos.length) {
      throw new BusinessException(
        'Um ou mais assentos não foram encontrados',
        'TICKET_SEAT_UNAVAILABLE',
        HttpStatus.UNPROCESSABLE_ENTITY,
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
          'TICKET_SEAT_UNAVAILABLE',
          HttpStatus.UNPROCESSABLE_ENTITY,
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
          'TICKET_SEAT_UNAVAILABLE',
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
      return necessidade === 'OBESIDADE';
    }
    if (tipo === 'CADEIRANTE') {
      return necessidade === 'CADEIRANTE';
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
