import { DataSource, QueryFailedError } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { Assento } from '../../../assentos/entities/assento.entity';
import { Ingresso } from '../../entities/ingresso.entity';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';

const descreverPostgres =
  process.env.POSTGRES_TEST === '1' ? describe : describe.skip;

descreverPostgres('Schema de ingressos no PostgreSQL', () => {
  let dataSource: DataSource;
  let assento: Assento;

  beforeEach(async () => {
    dataSource = new DataSource(postgresTestOptions());
    await dataSource.initialize();

    assento = await dataSource.getRepository(Assento).save(
      dataSource.getRepository(Assento).create({
        fila: 'A',
        numero: 1,
        tipo: 'SIMPLES',
        preferencial: false,
      }),
    );
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  function criarIngresso(
    numero: string,
    eventoId = 'evento-1',
    espectadorId = 1,
  ): Ingresso {
    const repository = dataSource.getRepository(Ingresso);
    return repository.create({
      eventoId,
      eventoTitulo: 'Concerto de Inverno',
      eventoInicio: new Date('2026-12-08T20:00:00.000Z'),
      eventoFim: new Date('2026-12-08T22:00:00.000Z'),
      espectadorId,
      titularNome: 'Maria Souza',
      titularCpf: '52998224725',
      numero,
      status: 'VALIDO',
      emitidoEm: new Date('2026-12-08T18:00:00.000Z'),
      usuarioEmissorId: 1,
      viasImpressas: 1,
    });
  }

  function criarAssentoDoIngresso(ingressoId: number): IngressoAssento {
    const repository = dataSource.getRepository(IngressoAssento);
    return repository.create({
      ingressoId,
      eventoId: 'evento-1',
      assentoId: assento.id,
      assentoIdentificacao: 'A1',
      assentoTipo: 'SIMPLES',
      status: 'VALIDO',
    });
  }

  it('impede o mesmo assento em dois ingressos válidos do mesmo evento', async () => {
    const ingressoRepository = dataSource.getRepository(Ingresso);
    const assentoRepository = dataSource.getRepository(IngressoAssento);

    const ingresso = await ingressoRepository.save(
      criarIngresso('2026-000001'),
    );
    await assentoRepository.save(criarAssentoDoIngresso(ingresso.id));

    await expect(
      assentoRepository.save(criarAssentoDoIngresso(ingresso.id)),
    ).rejects.toThrow(QueryFailedError);
  });

  it('libera o assento quando a linha anterior é cancelada', async () => {
    const ingressoRepository = dataSource.getRepository(Ingresso);
    const assentoRepository = dataSource.getRepository(IngressoAssento);

    const ingresso = await ingressoRepository.save(
      criarIngresso('2026-000002'),
    );
    const primeiro = await assentoRepository.save(
      criarAssentoDoIngresso(ingresso.id),
    );

    await assentoRepository.update(primeiro.id, { status: 'CANCELADO' });
    await expect(
      assentoRepository.save(criarAssentoDoIngresso(ingresso.id)),
    ).resolves.toBeDefined();
  });

  it('impede dois ingressos válidos do mesmo titular no mesmo evento', async () => {
    const repository = dataSource.getRepository(Ingresso);

    const primeiro = await repository.save(criarIngresso('2026-000003'));

    await expect(
      repository.save(criarIngresso('2026-000004')),
    ).rejects.toThrow(QueryFailedError);

    await repository.update(primeiro.id, { status: 'CANCELADO' });
    await expect(
      repository.save(criarIngresso('2026-000005')),
    ).resolves.toBeDefined();
  });

  it('mantém o número do ingresso único', async () => {
    const repository = dataSource.getRepository(Ingresso);

    await repository.save(criarIngresso('2026-000006'));

    await expect(
      repository.save(
        criarIngresso('2026-000006', 'evento-2', 2),
      ),
    ).rejects.toThrow(QueryFailedError);
  });
});
