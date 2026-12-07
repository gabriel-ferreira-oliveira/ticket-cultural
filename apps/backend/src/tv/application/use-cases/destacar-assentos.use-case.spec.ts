import type { MapaPublicoTvDto } from '@repo/utils';
import { Subject } from 'rxjs';
import type { ConsultarMapaPublico } from './consultar-mapa-publico.use-case';
import { DestacarAssentos } from './destacar-assentos.use-case';
import { LimitadorDeDestaque } from '../limitador-de-destaque';
import { DestaqueConflitoError } from '../../domain/errors/destaque-conflito.error';
import { DestaqueRateLimitError } from '../../domain/errors/destaque-rate-limit.error';
import { EventoTvNaoAtivoError } from '../../domain/errors/evento-tv-nao-ativo.error';
import type { EventoAtivoPort } from '../ports/evento-ativo.port';
import type { RegistroDeDestaquesPort } from '../ports/registro-de-destaques.port';
import type { ResultadoDestaque } from '../../domain/politica-de-destaque';

const evento = {
  id: 'evento-1',
  titulo: 'Concerto de Inverno',
  descricao: null,
  inicio: '2026-12-07T20:00:00.000Z',
  fim: '2026-12-07T22:00:00.000Z',
  sala: 'Teatro Municipal',
  demo: true,
};

const mapa: MapaPublicoTvDto = {
  evento,
  assentos: [
    {
      identificacao: 'D6',
      fila: 'D',
      numero: 6,
      tipo: 'SIMPLES',
      disponivel: true,
    },
    {
      identificacao: 'B16',
      fila: 'B',
      numero: 16,
      tipo: 'SIMPLES',
      disponivel: false,
    },
    {
      identificacao: 'H32',
      fila: 'H',
      numero: 32,
      tipo: 'SIMPLES',
      disponivel: true,
    },
  ],
  destaques: {
    assentos: [],
    selecaoAtual: [],
    atualizadoEm: new Date(0).toISOString(),
  },
  atualizadoEm: new Date(0).toISOString(),
};

const resultado: ResultadoDestaque = {
  eventoId: evento.id,
  destaque: {
    assentos: ['D6'],
    selecaoAtual: ['D6'],
    atualizadoEm: '2026-12-07T12:00:00.000Z',
  },
  mudou: true,
};

function criarCaso(opcoes: {
  evento?: typeof evento | null;
  mapa?: MapaPublicoTvDto;
}) {
  const eventoAtivo: EventoAtivoPort = {
    buscar: jest
      .fn()
      .mockResolvedValue(opcoes.evento === undefined ? evento : opcoes.evento),
  };
  const mapaPublico = {
    executar: jest.fn().mockResolvedValue(opcoes.mapa ?? mapa),
  } as unknown as ConsultarMapaPublico;
  const atualizar = jest.fn().mockReturnValue(resultado);
  const registro: RegistroDeDestaquesPort = {
    atualizacoes$: new Subject<ResultadoDestaque>().asObservable(),
    atualizar,
    remover: jest.fn(),
    snapshot: jest.fn(),
    expirar: jest.fn(),
  };
  const limitador = new LimitadorDeDestaque();
  const caso = new DestacarAssentos(
    eventoAtivo,
    mapaPublico,
    registro,
    limitador,
  );
  return { caso, atualizar, eventoAtivo };
}

describe('DestacarAssentos', () => {
  it('publica apenas assentos disponíveis do evento ativo', async () => {
    const { caso, atualizar } = criarCaso({});
    const resposta = await caso.executar('u1', evento.id, ['D6', 'H32'], 1_000);
    expect(resposta).toBe(resultado);
    expect(atualizar).toHaveBeenCalledWith(
      'u1',
      evento.id,
      ['D6', 'H32'],
      1_000,
    );
  });

  it('recusa assento indisponível ou inexistente', async () => {
    const { caso, atualizar } = criarCaso({});
    await expect(
      caso.executar('u1', evento.id, ['D6', 'B16', 'Z99'], 1_000),
    ).rejects.toMatchObject({
      name: 'DestaqueConflitoError',
      assentos: ['B16', 'Z99'],
    } satisfies Partial<DestaqueConflitoError>);
    expect(atualizar).not.toHaveBeenCalled();
  });

  it('recusa identificação vazia', async () => {
    const { caso } = criarCaso({});
    await expect(
      caso.executar('u1', evento.id, ['D6', '  '], 1_000),
    ).rejects.toBeInstanceOf(DestaqueConflitoError);
  });

  it('recusa evento diferente do ativo', async () => {
    const { caso } = criarCaso({});
    await expect(
      caso.executar('u1', 'outro-evento', ['D6'], 1_000),
    ).rejects.toBeInstanceOf(EventoTvNaoAtivoError);
  });

  it('recusa quando não há evento ativo', async () => {
    const { caso } = criarCaso({ evento: null });
    await expect(
      caso.executar('u1', evento.id, ['D6'], 1_000),
    ).rejects.toBeInstanceOf(EventoTvNaoAtivoError);
  });

  it('propaga o limite de requisições', async () => {
    const { caso } = criarCaso({});
    for (let indice = 0; indice < 5; indice += 1) {
      await caso.executar('u1', evento.id, ['D6'], 1_000 + indice);
    }
    await expect(
      caso.executar('u1', evento.id, ['D6'], 1_000 + 5),
    ).rejects.toBeInstanceOf(DestaqueRateLimitError);
  });
});
