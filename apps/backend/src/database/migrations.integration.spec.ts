import { DataSource } from 'typeorm';
import { join } from 'path';
import { User } from '../users/entities/user.entity';
import { Perfil } from '../perfis/entities/perfil.entity';
import { Funcionalidade } from '../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../perfis/entities/funcionalidade-acao.entity';
import { Categoria } from '../categorias/entities/categoria.entity';
import { Filme } from '../filmes/entities/filme.entity';
import { Assento } from '../assentos/entities/assento.entity';
import { BloqueioAssento } from '../assentos/entities/bloqueio-assento.entity';
import { LogAuditoria } from '../common/audit/entities/log-auditoria.entity';
import { DashboardSettings } from '../dashboard/infrastructure/entities/dashboard-settings.entity';
import { DashboardAccessLog } from '../dashboard/infrastructure/entities/dashboard-access-log.entity';

describe('Database Migrations Integration', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [
        User,
        Perfil,
        Funcionalidade,
        FuncionalidadeAcao,
        Categoria,
        Filme,
        Assento,
        BloqueioAssento,
        LogAuditoria,
        DashboardSettings,
        DashboardAccessLog,
      ],
      migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
      synchronize: false,
      migrationsRun: false,
      logging: false,
    });
    await dataSource.initialize();
  });

  afterEach(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should apply all migrations on an empty in-memory database', async () => {
    const executedMigrations = await dataSource.runMigrations();
    expect(executedMigrations.length).toBe(8);
    expect(executedMigrations[0].name).toContain('InitialSchema');
    expect(executedMigrations[1].name).toContain(
      'CreateFuncionalidadesAndAcoes',
    );
    expect(executedMigrations[2].name).toContain(
      'CreateFilmesAndFilmesCategorias',
    );
    expect(executedMigrations[3].name).toContain('CreateAssentos');
    expect(executedMigrations[4].name).toContain('CreateLogAuditoria');
    expect(executedMigrations[5].name).toContain('CreateBloqueiosAssento');
    expect(executedMigrations[6].name).toContain('CreateDashboardSettings');
    expect(executedMigrations[7].name).toContain('CreateDashboardAccessLog');
  });

  it('should create tables users, perfis, users_perfis, categorias, funcionalidades, funcionalidades_acoes, perfis_funcionalidades_acoes, filmes and filmes_categorias', async () => {
    await dataSource.runMigrations();
    const queryRunner = dataSource.createQueryRunner();

    const tables = [
      'users',
      'perfis',
      'categorias',
      'users_perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'perfis_funcionalidades_acoes',
      'filmes',
      'filmes_categorias',
      'assentos',
      'log_auditoria',
      'bloqueios_assento',
      'dashboard_settings',
      'dashboard_access_log',
    ];
    for (const table of tables) {
      const tableExists = await queryRunner.hasTable(table);
      expect(tableExists).toBe(true);
    }

    for (const table of [
      'users',
      'perfis',
      'categorias',
      'funcionalidades',
      'funcionalidades_acoes',
      'filmes',
    ]) {
      const columns = await queryRunner.getTable(table);
      expect(columns?.findColumnByName('id')).toBeDefined();
      expect(columns?.findColumnByName('version')).toBeDefined();
      expect(columns?.findColumnByName('createdAt')).toBeDefined();
      expect(columns?.findColumnByName('updatedAt')).toBeDefined();
      expect(columns?.findColumnByName('deletedAt')).toBeDefined();
      expect(columns?.findColumnByName('ultimoUsuarioId')).toBeDefined();
    }

    const filmesTable = await queryRunner.getTable('filmes');
    expect(filmesTable?.findColumnByName('titulo')).toBeDefined();
    expect(filmesTable?.findColumnByName('ano')).toBeDefined();
    expect(filmesTable?.findColumnByName('diretor')).toBeDefined();
    expect(filmesTable?.findColumnByName('duracao')).toBeDefined();
    expect(filmesTable?.findColumnByName('sinopse')).toBeDefined();
    expect(filmesTable?.findColumnByName('generos')).toBeDefined();
    expect(filmesTable?.findColumnByName('ativo')).toBeDefined();

    const filmesCategoriasTable =
      await queryRunner.getTable('filmes_categorias');
    expect(filmesCategoriasTable?.findColumnByName('filme_id')).toBeDefined();
    expect(
      filmesCategoriasTable?.findColumnByName('categoria_id'),
    ).toBeDefined();

    const perfilTable = await queryRunner.getTable('perfis');
    expect(perfilTable?.findColumnByName('roles')).toBeUndefined();

    await queryRunner.release();
  });

  it('should revert all migrations cleanly', async () => {
    await dataSource.runMigrations();
    await dataSource.undoLastMigration(); // Undo CreateDashboardAccessLog
    await dataSource.undoLastMigration(); // Undo CreateDashboardSettings
    await dataSource.undoLastMigration(); // Undo CreateBloqueiosAssento
    await dataSource.undoLastMigration(); // Undo CreateLogAuditoria
    await dataSource.undoLastMigration(); // Undo CreateAssentos
    await dataSource.undoLastMigration(); // Undo CreateFilmesAndFilmesCategorias
    await dataSource.undoLastMigration(); // Undo CreateFuncionalidadesAndAcoes
    await dataSource.undoLastMigration(); // Undo InitialSchema

    const queryRunner = dataSource.createQueryRunner();
    const tables = [
      'users',
      'perfis',
      'categorias',
      'users_perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'perfis_funcionalidades_acoes',
      'filmes',
      'filmes_categorias',
      'assentos',
      'log_auditoria',
      'bloqueios_assento',
      'dashboard_settings',
      'dashboard_access_log',
    ];
    for (const table of tables) {
      const tableExists = await queryRunner.hasTable(table);
      expect(tableExists).toBe(false);
    }
    await queryRunner.release();
  });

  it('should reject two active categorias with the same nome (partial unique index)', async () => {
    await dataSource.runMigrations();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.query(
      'INSERT INTO "categorias" ("id", "version", "nome", "ativo", "valor") VALUES (?, ?, ?, ?, ?)',
      ['categoria-1', 1, 'Eletrônicos', 1, 1000],
    );

    await expect(
      queryRunner.query(
        'INSERT INTO "categorias" ("id", "version", "nome", "ativo", "valor") VALUES (?, ?, ?, ?, ?)',
        ['categoria-2', 1, 'Eletrônicos', 1, 2000],
      ),
    ).rejects.toThrow();
    await queryRunner.release();
  });

  it('should reject two active funcionalidades with the same nome, but allow reusing after soft-delete', async () => {
    await dataSource.runMigrations();
    const repo = dataSource.getRepository(Funcionalidade);

    const f1 = repo.create({ nome: 'categorias' });
    await repo.save(f1);

    const f2 = repo.create({ nome: 'categorias' });
    await expect(repo.save(f2)).rejects.toThrow();

    await repo.softRemove(f1);

    const f3 = repo.create({ nome: 'categorias' });
    const saved = await repo.save(f3);
    expect(saved.id).toBeDefined();
    expect(saved.id).not.toBe(f1.id);
  });

  it('should reject duplicate active (funcionalidadeId, acao), but allow after soft-delete with new ID', async () => {
    await dataSource.runMigrations();
    const funcRepo = dataSource.getRepository(Funcionalidade);
    const acaoRepo = dataSource.getRepository(FuncionalidadeAcao);

    const func = await funcRepo.save(funcRepo.create({ nome: 'categorias' }));

    const a1 = await acaoRepo.save(
      acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' }),
    );

    const a2 = acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' });
    await expect(acaoRepo.save(a2)).rejects.toThrow();

    await acaoRepo.softRemove(a1);

    const a3 = acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' });
    const saved = await acaoRepo.save(a3);
    expect(saved.id).toBeDefined();
    expect(saved.id).not.toBe(a1.id);
  });

  it('should reject duplicate active (titulo, ano) on filmes, but allow reusing after soft-delete', async () => {
    await dataSource.runMigrations();
    const insertFilme =
      'INSERT INTO "filmes" ("id", "version", "titulo", "ano", "diretor", "duracao", "sinopse", "generos", "ativo") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
    const interestelar = [
      'filme-1',
      1,
      'Interestelar',
      2014,
      'Christopher Nolan',
      169,
      '<p>Sinopse Interestelar</p>',
      '["Ficção Científica","Drama"]',
      1,
    ];

    await dataSource.query(insertFilme, interestelar);
    await expect(
      dataSource.query(insertFilme, [
        'filme-2',
        1,
        'Interestelar',
        2014,
        'Outro Diretor',
        120,
        '<p>Outra Sinopse</p>',
        '["Ficção Científica"]',
        1,
      ]),
    ).rejects.toThrow();

    await dataSource.query(
      'UPDATE "filmes" SET "deletedAt" = datetime(\'now\') WHERE "id" = ?',
      ['filme-1'],
    );
    await expect(
      dataSource.query(insertFilme, [
        'filme-3',
        1,
        'Interestelar',
        2014,
        'Outro Diretor',
        120,
        '<p>Outra Sinopse</p>',
        '["Ficção Científica"]',
        1,
      ]),
    ).resolves.toBeDefined();
  });
});
