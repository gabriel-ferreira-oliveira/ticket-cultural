import type { MapaPublicoTvDto } from '@repo/utils';
import { Subject } from 'rxjs';
import { PublicadorDeMapa } from '../../common/events/publicador-de-mapa.service';
import type { ConsultarMapaPublico } from './use-cases/consultar-mapa-publico.use-case';
import type { RegistroDeDestaquesPort } from './ports/registro-de-destaques.port';
import type { ResultadoDestaque } from '../domain/politica-de-destaque';
import { TvStreamService, type TvSseMessage } from './tv-stream.service';

const mapa: MapaPublicoTvDto = {
  evento: {
    id: 'evento-1',
    titulo: 'Concerto de Inverno',
    descricao: null,
    inicio: '2026-12-07T20:00:00.000Z',
    fim: '2026-12-07T22:00:00.000Z',
    sala: 'Teatro Municipal',
    demo: true,
  },
  assentos: [],
  destaques: {
    assentos: [],
    selecaoAtual: [],
    atualizadoEm: new Date(0).toISOString(),
  },
  atualizadoEm: new Date(0).toISOString(),
};

function aguardar(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('TvStreamService', () => {
  it('envia snapshot, destaque e mapa', async () => {
    const destaques = new Subject<ResultadoDestaque>();
    let chamadas = 0;
    // Dublê estrutural do caso de uso; o stream só usa `executar`.

    const mapaPublico = {
      executar: (): Promise<MapaPublicoTvDto> => {
        chamadas += 1;
        return Promise.resolve(mapa);
      },
    } as unknown as ConsultarMapaPublico;
    const registro: RegistroDeDestaquesPort = {
      atualizacoes$: destaques.asObservable(),
      atualizar: () => {
        throw new Error('não usado neste teste');
      },
      remover: () => null,
      snapshot: () => ({
        assentos: [],
        selecaoAtual: [],
        atualizadoEm: new Date(0).toISOString(),
      }),
      expirar: () => [],
    };
    const publicador = new PublicadorDeMapa();
    const service = new TvStreamService(mapaPublico, registro, publicador);

    const mensagens: TvSseMessage[] = [];
    const assinatura = service.conectar(1_000).subscribe((mensagem) => {
      mensagens.push(mensagem);
    });

    await aguardar();
    expect(mensagens[0]?.type).toBe('snapshot');

    destaques.next({
      eventoId: 'evento-1',
      destaque: {
        assentos: ['D6'],
        selecaoAtual: ['D6'],
        atualizadoEm: '2026-12-07T12:00:00.000Z',
      },
      mudou: true,
    });
    await aguardar();
    expect(mensagens.some((mensagem) => mensagem.type === 'destaque')).toBe(
      true,
    );

    publicador.publicar();
    await aguardar();
    expect(mensagens.some((mensagem) => mensagem.type === 'mapa')).toBe(true);
    expect(chamadas).toBe(2);

    assinatura.unsubscribe();
  });
});
