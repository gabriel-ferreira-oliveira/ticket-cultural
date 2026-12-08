import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { Assento } from '../../entities/assento.entity';
import { TypeOrmAssentoRepositorioAdapter } from './typeorm-assento-repositorio.adapter';

describe('TypeOrmAssentoRepositorioAdapter', () => {
  let dataSource: DataSource;
  let adapter: TypeOrmAssentoRepositorioAdapter;

  beforeEach(async () => {
    dataSource = new DataSource(postgresTestOptions([Assento]));
    await dataSource.initialize();
    adapter = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      new TransacaoContext(),
    );
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('grava e busca por identificação', async () => {
    const criado = await adapter.criar({
      fila: 'A',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: 1,
    });

    expect(criado.id).toBeDefined();
    expect(criado.version).toBe(1);
    await expect(adapter.buscarPorId(criado.id)).resolves.toMatchObject({
      fila: 'A',
      numero: 1,
      tipo: 'SIMPLES',
    });
    await expect(adapter.buscarPorIdentificacao('A', 1)).resolves.toMatchObject(
      { id: criado.id },
    );
  });

  it('impede identificação duplicada', async () => {
    const dados = {
      fila: 'A',
      numero: 1,
      tipo: 'SIMPLES' as const,
      preferencial: false,
      ultimoUsuarioId: null,
    };

    await adapter.criar(dados);
    await expect(adapter.criar(dados)).rejects.toBeDefined();
  });

  it('atualiza com version e rejeita versão antiga', async () => {
    const criado = await adapter.criar({
      fila: 'B',
      numero: 2,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });

    const atualizado = await adapter.atualizar(criado.id, {
      preferencial: true,
      version: criado.version,
      ultimoUsuarioId: 2,
    });

    expect(atualizado).toMatchObject({
      preferencial: true,
      version: 2,
      ultimoUsuarioId: 2,
    });

    await expect(
      adapter.atualizar(criado.id, {
        preferencial: false,
        version: 1,
        ultimoUsuarioId: null,
      }),
    ).resolves.toBeNull();
  });

  it('grava lote e pagina a listagem', async () => {
    const criados = await adapter.criarEmLote([
      {
        fila: 'C',
        numero: 1,
        tipo: 'SIMPLES',
        preferencial: false,
        ultimoUsuarioId: null,
      },
      {
        fila: 'C',
        numero: 2,
        tipo: 'DUPLO',
        preferencial: false,
        ultimoUsuarioId: null,
      },
    ]);

    expect(criados).toHaveLength(2);

    const pagina = await adapter.listar({ fila: 'C' }, 1, 1);
    expect(pagina.total).toBe(2);
    expect(pagina.items).toHaveLength(1);
  });

  it('carrega assentos para emissão em ordem crescente de id', async () => {
    const primeiro = await adapter.criar({
      fila: 'D',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });
    const segundo = await adapter.criar({
      fila: 'D',
      numero: 2,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });

    const carregados = await adapter.carregarParaEmissao([
      segundo.id,
      primeiro.id,
    ]);

    expect(carregados.map((item) => item.id)).toEqual(
      [primeiro.id, segundo.id].sort(),
    );
  });
});
