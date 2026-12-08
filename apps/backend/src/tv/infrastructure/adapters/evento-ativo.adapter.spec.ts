import { Evento } from '../../../evento/entities/evento.entity';
import type { ConsultarEventoAtivoUseCase } from '../../../evento/application/use-cases/consultar-evento-ativo.use-case';
import { EventoAtivoAdapter } from './evento-ativo.adapter';

function criarEvento(): Evento {
  return Object.assign(new Evento(), {
    id: 'evento-1',
    titulo: 'Concerto de Inverno',
    descricao: 'Orquestra',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 15,
    status: 'Em Andamento',
    data_horario_inicio: new Date('2026-12-08T20:00:00.000Z'),
    data_horario_fim: new Date('2026-12-08T22:00:00.000Z'),
  });
}

describe('EventoAtivoAdapter', () => {
  it('mapeia o evento ativo real para o contrato da TV', async () => {
    const consultar = {
      executar: jest.fn().mockResolvedValue({
        eventoAtivo: { evento: criarEvento(), encerraEm: new Date() },
        proximoEvento: null,
      }),
    };
    const adapter = new EventoAtivoAdapter(
      consultar as unknown as ConsultarEventoAtivoUseCase,
    );

    await expect(adapter.buscar()).resolves.toEqual({
      id: 'evento-1',
      titulo: 'Concerto de Inverno',
      descricao: 'Orquestra',
      inicio: '2026-12-08T20:00:00.000Z',
      fim: '2026-12-08T22:00:00.000Z',
      sala: 'Teatro Municipal',
      demo: false,
    });
  });

  it('retorna null quando não existe evento ativo', async () => {
    const consultar = {
      executar: jest.fn().mockResolvedValue({
        eventoAtivo: null,
        proximoEvento: null,
      }),
    };
    const adapter = new EventoAtivoAdapter(
      consultar as unknown as ConsultarEventoAtivoUseCase,
    );

    await expect(adapter.buscar()).resolves.toBeNull();
  });
});
