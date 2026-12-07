import type {
  MapaAssentoDto,
  MapaDoEventoDto,
  SituacaoNoEvento,
} from '@repo/utils';
import { EventoInvalidoError } from '../../domain/errors/evento-invalido.error';
import { AssentoRepositorioPort } from '../ports/assento-repositorio.port';
import { BloqueioAssentoRepositorioPort } from '../ports/bloqueio-assento-repositorio.port';
import { EventoConsultaPort } from '../ports/evento-consulta.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';

export class ConsultarMapa {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    private readonly eventos: EventoConsultaPort,
    private readonly ingressos: IngressoConsultaPort,
  ) {}

  async executar(eventoId: string): Promise<MapaDoEventoDto> {
    const evento = await this.eventos.buscarEvento(eventoId);
    if (!evento) {
      throw new EventoInvalidoError('Evento não encontrado');
    }

    return this.montarMapa(eventoId);
  }

  /**
   * Monta o mapa sem validar a existência do evento no módulo de Eventos.
   * A TV usa esta entrada com o evento ativo resolvido pela própria porta.
   */
  async montarMapa(eventoId: string): Promise<MapaDoEventoDto> {
    const todos = await this.assentos.listar({}, 1, 1000);
    const fixos = todos.items.filter((assento) => assento.fila !== 'IMP');
    const assentoIds = fixos.map((assento) => assento.id);

    const [bloqueios, ocupados] = await Promise.all([
      this.bloqueios.listarVigentes(eventoId),
      this.ingressos.buscarAssentosComIngressoValidoNoEscopo(
        assentoIds,
        eventoId,
      ),
    ]);

    const bloqueioPorAssento = new Map(
      bloqueios.map((bloqueio) => [bloqueio.assentoId, bloqueio]),
    );

    const assentos: MapaAssentoDto[] = fixos.map((assento) => {
      let situacao: SituacaoNoEvento = 'DISPONIVEL';
      let bloqueioId: string | null = null;
      if (ocupados.has(assento.id)) {
        situacao = 'OCUPADO';
      } else {
        const bloqueio = bloqueioPorAssento.get(assento.id);
        if (bloqueio) {
          bloqueioId = bloqueio.id;
          situacao =
            bloqueio.motivo === 'MANUTENCAO'
              ? 'BLOQUEADO_MANUTENCAO'
              : 'BLOQUEADO_RESERVA';
        }
      }

      return {
        assentoId: assento.id,
        fila: assento.fila,
        numero: assento.numero,
        identificacao: `${assento.fila}${assento.numero}`,
        tipo: assento.tipo,
        preferencial: assento.preferencial,
        situacao,
        bloqueioId,
      };
    });

    return { eventoId, assentos };
  }
}
