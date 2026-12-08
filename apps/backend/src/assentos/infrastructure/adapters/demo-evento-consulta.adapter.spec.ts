import { EVENTO_DEMO_ID } from '../../../common/demo/evento-demo';
import { DemoEventoConsultaAdapter } from './demo-evento-consulta.adapter';

describe('DemoEventoConsultaAdapter', () => {
  let adapter: DemoEventoConsultaAdapter;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    delete process.env.TV_DEMO;
    adapter = new DemoEventoConsultaAdapter();
  });

  afterEach(() => {
    jest.useRealTimers();
    delete process.env.TV_DEMO;
  });

  it('busca o evento demo pelo id e ignora outros ids', async () => {
    await expect(adapter.buscarEvento(EVENTO_DEMO_ID)).resolves.toMatchObject({
      id: EVENTO_DEMO_ID,
    });
    await expect(adapter.buscarEvento('outro')).resolves.toBeNull();
  });

  it('lista o evento demo enquanto ele não terminou', async () => {
    const eventos = await adapter.listarEventosFuturos();
    expect(eventos).toHaveLength(1);
    expect(eventos[0].id).toBe(EVENTO_DEMO_ID);
  });

  it('desabilita o evento demo quando TV_DEMO=false', async () => {
    process.env.TV_DEMO = 'false';

    await expect(adapter.buscarEvento(EVENTO_DEMO_ID)).resolves.toBeNull();
    await expect(adapter.listarEventosFuturos()).resolves.toEqual([]);
  });
});
