import { EVENTO_DEMO_ID } from '../../../common/demo/evento-demo';
import { DemoEventoAdapter } from './demo-evento.adapter';

describe('DemoEventoAdapter', () => {
  let adapter: DemoEventoAdapter;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    delete process.env.INGRESSO_DEMO;
    adapter = new DemoEventoAdapter();
  });

  afterEach(() => {
    jest.useRealTimers();
    delete process.env.INGRESSO_DEMO;
  });

  it('lista o evento demo com a janela de antecedência e tolerância', async () => {
    const eventos = await adapter.listarDisponiveis(
      new Date('2026-12-08T15:00:00.000Z'),
    );

    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      id: EVENTO_DEMO_ID,
      titulo: 'Concerto de Inverno',
      antecedenciaEmissaoHoras: 24,
      toleranciaEmissaoMinutos: 15,
      status: 'NAO_INICIADO',
    });
    expect(eventos[0].inicio.getHours()).toBe(20);
    expect(eventos[0].fim.getHours()).toBe(22);
  });

  it('calcula o status pelo horário', async () => {
    const durante = await adapter.listarDisponiveis(
      new Date(2026, 11, 8, 21, 0, 0),
    );
    const depois = await adapter.listarDisponiveis(
      new Date(2026, 11, 8, 23, 0, 0),
    );

    expect(durante[0].status).toBe('EM_ANDAMENTO');
    expect(depois[0].status).toBe('CONCLUIDO');
  });

  it('busca somente o evento demo', async () => {
    await expect(adapter.buscar(EVENTO_DEMO_ID)).resolves.toMatchObject({
      id: EVENTO_DEMO_ID,
    });
    await expect(adapter.buscar('outro-evento')).resolves.toBeNull();
  });

  it('desabilita o evento demo quando INGRESSO_DEMO=false', async () => {
    process.env.INGRESSO_DEMO = 'false';

    await expect(adapter.buscar(EVENTO_DEMO_ID)).resolves.toBeNull();
    await expect(
      adapter.listarDisponiveis(new Date()),
    ).resolves.toEqual([]);
  });
});
