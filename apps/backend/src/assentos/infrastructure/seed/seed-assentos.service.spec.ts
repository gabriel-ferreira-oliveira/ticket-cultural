import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { Assento } from '../../entities/assento.entity';
import { TypeOrmAssentoRepositorioAdapter } from '../adapters/typeorm-assento-repositorio.adapter';
import { LayoutTeatroService } from '../layout/layout-teatro.service';
import { SeedAssentosService } from './seed-assentos.service';

describe('SeedAssentosService', () => {
  let dataSource: DataSource;
  let repositorio: TypeOrmAssentoRepositorioAdapter;
  let service: SeedAssentosService;

  beforeEach(async () => {
    dataSource = new DataSource(postgresTestOptions([Assento]));
    await dataSource.initialize();
    repositorio = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      new TransacaoContext(),
    );
    service = new SeedAssentosService(repositorio, new LayoutTeatroService());
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('carrega os 390 assentos de forma idempotente', async () => {
    await service.executar();
    await service.executar();

    const todos = await repositorio.listar({}, 1, 1000);
    expect(todos.total).toBe(390);
    expect(todos.items.filter((item) => item.tipo === 'DUPLO')).toHaveLength(
      10,
    );
    expect(
      todos.items.filter((item) => item.tipo === 'CADEIRANTE'),
    ).toHaveLength(8);
    expect(
      todos.items
        .filter((item) => item.fila === 'IMP')
        .map((item) => item.numero),
    ).toEqual([1, 2]);
  });
});
