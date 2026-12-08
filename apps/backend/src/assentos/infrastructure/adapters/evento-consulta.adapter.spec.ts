import { Evento } from '../../../evento/entities/evento.entity';
import type { EventoPort as EventoDominioPort } from '../../../evento/application/ports/evento.port';
import { EventoConsultaAdapter } from './evento-consulta.adapter';

function criarEvento(overrides: Partial<Evento> = {}): Evento {
  return Object.assign(new Evento(), {
    id: 'evento-1',
    titulo: 'Concerto de Inverno',
    descricao: 'Orquestra',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 15,
    status: 'Não Iniciado',
    data_horario_inicio: new Date(Date.now() + 86_400_000),
    data_horario_fim: new Date(Date.now() + 90_000_000),
    ...overrides,
  });
}

describe('EventoConsultaAdapter', () => {
  it('busca o evento real e retorna apenas id e início', async () => {
    const evento = criarEvento();
    const eventos = { buscar: jest.fn().mockResolvedValue(evento) };
    const adapter = new EventoConsultaAdapter(
      eventos as unknown as EventoDominioPort,
    );

    await expect(adapter.buscarEvento('evento-1')).resolves.toEqual({
      id: 'evento-1',
      inicio: evento.data_horario_inicio,
    });
  });

  it('ignora eventos cancelados, desabilitados e passados na listagem', async () => {
    const futuro = criarEvento({ id: 'evento-futuro' });
    const passado = criarEvento({
      id: 'evento-passado',
      data_horario_inicio: new Date(Date.now() - 86_400_000),
    });
    const cancelado = criarEvento({
      id: 'evento-cancelado',
      status: 'Cancelado',
    });
    const eventos = {
      buscar: jest.fn(),
      listar: jest.fn().mockResolvedValue([passado, futuro, cancelado]),
    };
    const adapter = new EventoConsultaAdapter(
      eventos as unknown as EventoDominioPort,
    );

    await expect(adapter.listarEventosFuturos()).resolves.toEqual([
      { id: 'evento-futuro', inicio: futuro.data_horario_inicio },
    ]);
  });

  it('retorna null para evento cancelado', async () => {
    const eventos = {
      buscar: jest
        .fn()
        .mockResolvedValue(criarEvento({ status: 'Desabilitado' })),
    };
    const adapter = new EventoConsultaAdapter(
      eventos as unknown as EventoDominioPort,
    );

    await expect(adapter.buscarEvento('evento-1')).resolves.toBeNull();
  });
});
