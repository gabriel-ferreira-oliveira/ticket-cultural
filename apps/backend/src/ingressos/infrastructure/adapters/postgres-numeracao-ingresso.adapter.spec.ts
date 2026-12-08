import { DataSource, EntityManager } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { PostgresNumeracaoIngressoAdapter } from './postgres-numeracao-ingresso.adapter';

describe('PostgresNumeracaoIngressoAdapter', () => {
  const query = jest.fn();
  let transacao: TransacaoContext;
  let adapter: PostgresNumeracaoIngressoAdapter;

  beforeEach(() => {
    query.mockReset();
    transacao = new TransacaoContext();
    adapter = new PostgresNumeracaoIngressoAdapter(
      {
        manager: { query } as unknown as EntityManager,
      } as unknown as DataSource,
      transacao,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('formata o número como AAAA-000000', async () => {
    query.mockResolvedValue([{ valor: '123' }]);

    await expect(adapter.proximoNumero(2026)).resolves.toBe('2026-000123');
    expect(query).toHaveBeenCalledWith(
      `SELECT nextval('ingressos_numero_seq') AS valor`,
    );
  });

  it('usa o manager da transação quando existe', async () => {
    const queryTransacao = jest
      .fn()
      .mockResolvedValue([{ valor: '7' }]);
    query.mockResolvedValue([{ valor: '1' }]);

    jest
      .spyOn(transacao, 'atual')
      .mockReturnValue({ query: queryTransacao } as unknown as EntityManager);

    await expect(adapter.proximoNumero(2026)).resolves.toBe('2026-000007');
    expect(queryTransacao).toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });

  it('rejeita valor inválido da sequence', async () => {
    query.mockResolvedValue([{ valor: '0' }]);

    await expect(adapter.proximoNumero(2026)).rejects.toThrow();
  });
});
