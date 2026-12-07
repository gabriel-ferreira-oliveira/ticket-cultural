import type { MapaDoEventoDto } from '@repo/utils';
import { Subject } from 'rxjs';
import { ConsultarMapaPublico } from './consultar-mapa-publico.use-case';
import type { ConsultarMapa } from '../../../assentos/application/use-cases/consultar-mapa.use-case';
import type { EventoAtivoPort } from '../ports/evento-ativo.port';
import type { CenarioTvDemoPort } from '../ports/cenario-tv-demo.port';
import type { RegistroDeDestaquesPort } from '../ports/registro-de-destaques.port';
import type { ResultadoDestaque } from '../../domain/politica-de-destaque';

const evento = {
  id: 'evento-1',
  titulo: 'Concerto de Inverno',
  descricao: 'Demo',
  inicio: '2026-12-07T20:00:00.000Z',
  fim: '2026-12-07T22:00:00.000Z',
  sala: 'Teatro Municipal',
  demo: true,
};

const mapa: MapaDoEventoDto = {
  eventoId: evento.id,
  assentos: [
    {
      assentoId: 'id-d6',
      fila: 'D',
      numero: 6,
      identificacao: 'D6',
      tipo: 'SIMPLES',
      preferencial: false,
      situacao: 'DISPONIVEL',
      bloqueioId: null,
    },
    {
      assentoId: 'id-b16',
      fila: 'B',
      numero: 16,
      identificacao: 'B16',
      tipo: 'SIMPLES',
      preferencial: false,
      situacao: 'BLOQUEADO_MANUTENCAO',
      bloqueioId: 'bloqueio-1',
    },
  ],
};

function criarCaso(opcoes: {
  evento?: typeof evento | null;
  cenarioIndisponivel?: string[];
  destaques?: {
    assentos: string[];
    selecaoAtual: string[];
    atualizadoEm: string;
  };
}) {
  const eventoAtivo: EventoAtivoPort = {
    buscar: jest.fn().mockResolvedValue(opcoes.evento ?? null),
  };
  const consultarMapa = {
    montarMapa: jest.fn().mockResolvedValue(mapa),
  } as unknown as ConsultarMapa;
  const indisponiveis = new Set(opcoes.cenarioIndisponivel ?? []);
  const cenario: CenarioTvDemoPort = {
    estaIndisponivel: (id) => indisponiveis.has(id),
  };
  const registro: RegistroDeDestaquesPort = {
    atualizacoes$: new Subject<ResultadoDestaque>().asObservable(),
    atualizar: jest.fn(),
    remover: jest.fn(),
    snapshot: jest.fn().mockReturnValue(
      opcoes.destaques ?? {
        assentos: [],
        selecaoAtual: [],
        atualizadoEm: new Date(0).toISOString(),
      },
    ),
    expirar: jest.fn(),
  };
  const caso = new ConsultarMapaPublico(
    eventoAtivo,
    consultarMapa,
    cenario,
    registro,
  );
  return { caso, consultarMapa, registro, eventoAtivo };
}

describe('ConsultarMapaPublico', () => {
  it('devolve o evento, a disponibilidade e os destaques', async () => {
    const { caso } = criarCaso({
      evento,
      cenarioIndisponivel: ['D6'],
      destaques: {
        assentos: ['D6'],
        selecaoAtual: ['D6'],
        atualizadoEm: '2026-12-07T12:00:00.000Z',
      },
    });
    const resultado = await caso.executar(1_000);

    expect(resultado.evento?.titulo).toBe(evento.titulo);
    expect(resultado.assentos).toHaveLength(2);
    expect(
      resultado.assentos.find((assento) => assento.identificacao === 'D6')
        ?.disponivel,
    ).toBe(false);
    expect(
      resultado.assentos.find((assento) => assento.identificacao === 'B16')
        ?.disponivel,
    ).toBe(false);
    expect(resultado.destaques.assentos).toEqual(['D6']);
  });

  it('devolve estado vazio sem evento ativo', async () => {
    const { caso } = criarCaso({ evento: null });
    const resultado = await caso.executar(1_000);
    expect(resultado.evento).toBeNull();
    expect(resultado.assentos).toEqual([]);
    expect(resultado.destaques.assentos).toEqual([]);
  });
});
