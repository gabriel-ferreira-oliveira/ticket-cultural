import { Inject, Injectable } from '@nestjs/common';
import type { MapaPublicoTvDto } from '@repo/utils';
import { ConsultarMapa } from '../../../assentos/application/use-cases/consultar-mapa.use-case';
import {
  CENARIO_TV_DEMO_PORT,
  type CenarioTvDemoPort,
} from '../ports/cenario-tv-demo.port';
import {
  EVENTO_ATIVO_PORT,
  type EventoAtivoPort,
} from '../ports/evento-ativo.port';
import {
  REGISTRO_DE_DESTAQUES_PORT,
  type RegistroDeDestaquesPort,
} from '../ports/registro-de-destaques.port';

@Injectable()
export class ConsultarMapaPublico {
  constructor(
    @Inject(EVENTO_ATIVO_PORT)
    private readonly eventoAtivo: EventoAtivoPort,
    private readonly consultarMapa: ConsultarMapa,
    @Inject(CENARIO_TV_DEMO_PORT)
    private readonly cenarioDemo: CenarioTvDemoPort,
    @Inject(REGISTRO_DE_DESTAQUES_PORT)
    private readonly registro: RegistroDeDestaquesPort,
  ) {}

  async executar(agora: number = Date.now()): Promise<MapaPublicoTvDto> {
    const evento = await this.eventoAtivo.buscar();
    if (!evento) {
      return {
        evento: null,
        assentos: [],
        destaques: {
          assentos: [],
          selecaoAtual: [],
          atualizadoEm: new Date(agora).toISOString(),
        },
        atualizadoEm: new Date(agora).toISOString(),
      };
    }

    const mapa = await this.consultarMapa.montarMapa(evento.id);
    return {
      evento,
      assentos: mapa.assentos.map((assento) => ({
        identificacao: assento.identificacao,
        fila: assento.fila,
        numero: assento.numero,
        tipo: assento.tipo,
        disponivel:
          assento.situacao === 'DISPONIVEL' &&
          !this.cenarioDemo.estaIndisponivel(assento.identificacao),
      })),
      destaques: this.registro.snapshot(evento.id, agora),
      atualizadoEm: new Date(agora).toISOString(),
    };
  }
}
