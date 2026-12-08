import { DataSource } from 'typeorm';
import { postgresTestOptions } from './testing/postgres-test-data-source';

describe('PostgreSQL migrations', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = new DataSource(
      postgresTestOptions(undefined, {
        synchronize: false,
        dropSchema: true,
        migrationsRun: false,
      }),
    );
    await dataSource.initialize();
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('aplica todas as migrações em um banco vazio', async () => {
    const executed = await dataSource.runMigrations();

    expect(executed.length).toBeGreaterThan(0);
    expect(
      executed.some((migration) => migration.name.includes('InitialSchema')),
    ).toBe(true);
    expect(
      executed.some((migration) =>
        migration.name.includes('AddUsuarioPessoaFuncionario'),
      ),
    ).toBe(true);
    expect(
      executed.some((migration) =>
        migration.name.includes('FixEventosUuidPrimaryKey'),
      ),
    ).toBe(true);

    const queryRunner = dataSource.createQueryRunner();
    const tables = [
      'users',
      'eventos',
      'perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'perfis_funcionalidades_acoes',
      'assentos',
      'bloqueios_assento',
      'ingressos',
      'ingressos_dependentes',
      'ingressos_assentos',
      'log_auditoria',
      'log_acesso',
      'recuperacao_senha',
      'dashboard_settings',
      'dashboard_access_log',
      'Pessoa',
      'Funcionario',
      'Usuario',
    ];

    for (const table of tables) {
      await expect(queryRunner.hasTable(table)).resolves.toBe(true);
    }

    const eventos = await queryRunner.getTable('eventos');
    const eventoId = eventos?.findColumnByName('id');
    expect(eventoId?.type).toBe('uuid');

    const [evento] = await queryRunner.query(
      `INSERT INTO "eventos" (
        "version", "titulo", "descricao", "antecedencia_emissao_hora",
        "tempo_tolerancia", "status", "data_horario_inicio",
        "data_horario_fim"
      ) VALUES (1, '', '', 0, 0, '', now(), now())
      RETURNING "id"`,
    );
    expect(evento.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );

    const usuario = await queryRunner.getTable('Usuario');
    expect(usuario?.findColumnByName('id_usuario')).toBeDefined();
    expect(usuario?.findColumnByName('id_funcionario')).toBeDefined();
    expect(usuario?.findColumnByName('id_perfil')).toBeDefined();
    expect(usuario?.findColumnByName('email')).toBeDefined();
    expect(usuario?.findColumnByName('isSenhaProvisoria')).toBeDefined();
    expect(usuario?.findColumnByName('tentativas_falhas')).toBeDefined();
    expect(usuario?.findColumnByName('bloqueado_ate')).toBeDefined();

    const ingressos = await queryRunner.getTable('ingressos');
    expect(ingressos?.findColumnByName('evento_id')).toBeDefined();
    expect(ingressos?.findColumnByName('numero')).toBeDefined();
    expect(ingressos?.findColumnByName('status')).toBeDefined();
    expect(ingressos?.findColumnByName('ingresso_origem_id')).toBeDefined();

    const ingressosAssentos = await queryRunner.getTable('ingressos_assentos');
    expect(ingressosAssentos?.findColumnByName('assento_id')).toBeDefined();
    expect(ingressosAssentos?.findColumnByName('status')).toBeDefined();
    expect(
      ingressosAssentos?.findColumnByName('ingresso_dependente_id'),
    ).toBeDefined();

    const sequencia = await queryRunner.query(
      `SELECT nextval('ingressos_numero_seq') AS valor`,
    );
    expect(Number(sequencia[0].valor)).toBeGreaterThan(0);

    await queryRunner.release();
  });
});
