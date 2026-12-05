import type { FiltroAssentosDto, SituacaoNoEvento } from '@repo/utils';
import { EventoInvalidoError } from '../../domain/errors/evento-invalido.error';
import { IdentificacaoAssento } from '../../domain/identificacao-assento';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';
import { BloqueioAssentoRepositorioPort } from '../ports/bloqueio-assento-repositorio.port';
import { EventoConsultaPort } from '../ports/evento-consulta.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';

export interface AssentoComSituacao extends AssentoRegistro {
  situacao?: SituacaoNoEvento;
}

export interface ListarAssentosResultado {
  items: AssentoComSituacao[];
  total: number;
  page: number;
  limit: number;
}

export class ListarAssentos {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    private readonly eventos: EventoConsultaPort,
    private readonly ingressos: IngressoConsultaPort,
  ) {}

  async executar(filtro: FiltroAssentosDto): Promise<ListarAssentosResultado> {
    const page = filtro.page && filtro.page > 0 ? filtro.page : 1;
    const limit = filtro.limit && filtro.limit > 0 ? filtro.limit : 20;

    let fila: string | undefined;
    let numero: number | undefined;

    if (filtro.identificacao) {
      const identificacao = IdentificacaoAssento.criar(filtro.identificacao);
      fila = identificacao.fila;
      numero = identificacao.numero;
    }

    if (filtro.situacao && !filtro.eventoId) {
      throw new EventoInvalidoError(
        'Informe o evento para filtrar pela situação do assento',
      );
    }

    const consultaPage = filtro.eventoId ? 1 : page;
    const consultaLimit = filtro.eventoId ? 1000 : limit;

    const resultado = await this.assentos.listar(
      {
        fila,
        numero,
        tipo: filtro.tipo,
      },
      consultaPage,
      consultaLimit,
    );

    if (!filtro.eventoId) {
      return {
        items: resultado.items,
        total: resultado.total,
        page,
        limit,
      };
    }

    const evento = await this.eventos.buscarEvento(filtro.eventoId);
    if (!evento) {
      throw new EventoInvalidoError('Evento não encontrado');
    }

    const assentoIds = resultado.items.map((assento) => assento.id);
    const [bloqueios, ocupados] = await Promise.all([
      this.bloqueios.listarVigentes(filtro.eventoId),
      this.ingressos.buscarAssentosComIngressoValidoNoEscopo(
        assentoIds,
        filtro.eventoId,
      ),
    ]);
    const bloqueioPorAssento = new Map(
      bloqueios.map((bloqueio) => [bloqueio.assentoId, bloqueio]),
    );

    let items: AssentoComSituacao[] = resultado.items.map((assento) => {
      let situacao: SituacaoNoEvento = 'DISPONIVEL';
      if (ocupados.has(assento.id)) {
        situacao = 'OCUPADO';
      } else {
        const bloqueio = bloqueioPorAssento.get(assento.id);
        if (bloqueio) {
          situacao =
            bloqueio.motivo === 'MANUTENCAO'
              ? 'BLOQUEADO_MANUTENCAO'
              : 'BLOQUEADO_RESERVA';
        }
      }
      return { ...assento, situacao };
    });

    if (filtro.situacao) {
      items = items.filter((item) => item.situacao === filtro.situacao);
    }

    const total = items.length;
    const inicio = (page - 1) * limit;

    return {
      items: items.slice(inicio, inicio + limit),
      total,
      page,
      limit,
    };
  }
}
