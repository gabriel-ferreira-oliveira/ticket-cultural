import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../testing/postgres-test-data-source';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { SeedService } from './seed.service';
import { Perfil } from '../../perfis/entities/perfil.entity';
import { Funcionalidade } from '../../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../../perfis/entities/funcionalidade-acao.entity';
import { Pessoa } from '../../users/infrastructure/persistence/entities/pessoa.orm-entity';
import { FuncionarioOrmEntity } from '../../users/infrastructure/persistence/entities/funcionario.orm-entity';
import { UsuarioOrmEntity } from '../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { TransactionRunner } from '../../common/crud/transaction-runner';
import { PermissionsService } from '../../auth/permissions/permissions.service';
import { RolesCatalog } from '../../auth/permissions/roles-catalog';
import { SincronizarCatalogoRoles } from '../../perfis/application/use-cases/sincronizar-catalogo-roles.use-case';
import { TypeOrmSincronizacaoRolesAdapter } from '../../perfis/infrastructure/adapters/typeorm-sincronizacao-roles.adapter';
import { PermissionsServiceCacheAdapter } from '../../perfis/infrastructure/adapters/permissions-service-cache.adapter';
import { ADMIN_PERFIL_NOME, SENSITIVE_DATA_ROLE } from '@repo/utils';

describe('SeedService', () => {
  let dataSource: DataSource;
  let transactionRunner: TransactionRunner;
  let permissionsServiceMock: Partial<PermissionsService>;
  let configService: ConfigService;
  const adminConfig: Record<string, string | undefined> = {
    ADMIN_EMAIL: 'admin@ueg.br',
    ADMIN_PASSWORD: 'SenhaForte@123',
    ADMIN_CPF: '529.982.247-25',
    ADMIN_DATA_NASCIMENTO: '1970-01-01',
    ADMIN_TELEFONE: '62999991234',
    ADMIN_CEP: '74000-000',
    ADMIN_ENDERECO: 'Rua do Administrador, 1',
    ADMIN_BAIRRO: 'Centro',
  };

  beforeEach(async () => {
    RolesCatalog.clearForTests();
    RolesCatalog.register('users:read');
    RolesCatalog.register('users:create');
    RolesCatalog.register('categorias:read');
    RolesCatalog.register(SENSITIVE_DATA_ROLE);

    dataSource = new DataSource(
      postgresTestOptions(
        [
          Perfil,
          Funcionalidade,
          FuncionalidadeAcao,
          Pessoa,
          FuncionarioOrmEntity,
          UsuarioOrmEntity,
        ],
        { logging: false },
      ),
    );
    await dataSource.initialize();
    transactionRunner = new TransactionRunner(dataSource);

    permissionsServiceMock = {
      invalidateAll: jest.fn(),
      invalidate: jest.fn(),
    };
  });

  afterEach(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  const createService = (
    envConfig: Record<string, string | undefined> = {},
  ) => {
    const configuracao = { ...adminConfig, ...envConfig };
    configService = {
      get: jest.fn((key: string) => configuracao[key]),
    } as unknown as ConfigService;

    const sincronizacao = new TypeOrmSincronizacaoRolesAdapter(
      transactionRunner,
    );
    const cache = new PermissionsServiceCacheAdapter(
      permissionsServiceMock as PermissionsService,
    );
    const registrador = { log: jest.fn() };
    const useCase = new SincronizarCatalogoRoles(
      sincronizacao,
      cache,
      registrador,
    );

    return new SeedService(useCase, transactionRunner, configService);
  };

  it('should populate funcionalidades and funcionalidades_acoes from RolesCatalog and link all active actions to Administrador perfil', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    const funcRepo = dataSource.getRepository(Funcionalidade);
    const acaoRepo = dataSource.getRepository(FuncionalidadeAcao);
    const perfilRepo = dataSource.getRepository(Perfil);

    const funcionalidades = await funcRepo.find();
    const acoes = await acaoRepo.find({ relations: ['funcionalidade'] });
    const adminPerfil = await perfilRepo.findOne({
      where: { nome: ADMIN_PERFIL_NOME },
      relations: ['acoes', 'acoes.funcionalidade'],
    });

    expect(funcionalidades.map((f) => f.nome).sort()).toEqual(
      ['categorias', 'global', 'users'].sort(),
    );
    expect(
      acoes.map((a) => `${a.funcionalidade.nome}:${a.acao}`).sort(),
    ).toEqual(
      [
        'users:read',
        'users:create',
        'categorias:read',
        SENSITIVE_DATA_ROLE,
      ].sort(),
    );
    expect(adminPerfil).toBeDefined();
    expect(adminPerfil?.sistema).toBe(true);
    expect(adminPerfil?.acoes.length).toBe(4);
    expect(adminPerfil?.roles.sort()).toEqual(
      [
        'users:read',
        'users:create',
        'categorias:read',
        SENSITIVE_DATA_ROLE,
      ].sort(),
    );
  });

  it('should soft-delete FuncionalidadeAcao (and Funcionalidade when empty) when a role is removed from RolesCatalog', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    // Remove categorias:read and users:create from catalog
    RolesCatalog.clearForTests();
    RolesCatalog.register('users:read');
    await service.onApplicationBootstrap();

    const funcRepo = dataSource.getRepository(Funcionalidade);
    const acaoRepo = dataSource.getRepository(FuncionalidadeAcao);

    const activeAcoes = await acaoRepo.find({
      relations: ['funcionalidade'],
      withDeleted: false,
    });
    expect(
      activeAcoes.map((a) => `${a.funcionalidade.nome}:${a.acao}`),
    ).toEqual(['users:read']);

    // Check soft-deleted acoes exist with deletedAt
    const deletedAcoes = await acaoRepo.find({
      withDeleted: true,
    });
    const softDeleted = deletedAcoes.filter((a) => a.deletedAt !== null);
    expect(softDeleted.length).toBe(3);

    // Funcionalidade "categorias" should be soft-deleted because it has no active actions
    const categoriasFunc = await funcRepo.findOne({
      where: { nome: 'categorias' },
      withDeleted: true,
    });
    expect(categoriasFunc?.deletedAt).not.toBeNull();

    // Funcionalidade "users" should still be active
    const usersFunc = await funcRepo.findOne({
      where: { nome: 'users' },
      withDeleted: false,
    });
    expect(usersFunc).toBeDefined();
    expect(usersFunc?.deletedAt).toBeNull();
  });

  it('should create a brand new UUID when a previously soft-deleted action is re-added to RolesCatalog (never restoring old ID)', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    const acaoRepo = dataSource.getRepository(FuncionalidadeAcao);
    const initialCategoriasRead = await acaoRepo.findOne({
      where: { acao: 'read', funcionalidade: { nome: 'categorias' } },
      relations: ['funcionalidade'],
    });
    const oldId = initialCategoriasRead!.id;

    // Remove it
    RolesCatalog.clearForTests();
    RolesCatalog.register('users:read');
    await service.onApplicationBootstrap();

    // Re-add it
    RolesCatalog.register('categorias:read');
    await service.onApplicationBootstrap();

    const activeCategoriasRead = await acaoRepo.findOne({
      where: { acao: 'read', funcionalidade: { nome: 'categorias' } },
      relations: ['funcionalidade'],
    });
    expect(activeCategoriasRead).toBeDefined();
    expect(activeCategoriasRead?.id).not.toBe(oldId);
  });

  it('should automatically link newly synced actions to Administrador perfil and invalidate permissions cache', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    (permissionsServiceMock.invalidateAll as jest.Mock).mockClear();

    // Add new role to catalog
    RolesCatalog.register('perfis:sync');
    await service.onApplicationBootstrap();

    const perfilRepo = dataSource.getRepository(Perfil);
    const adminPerfil = await perfilRepo.findOne({
      where: { nome: ADMIN_PERFIL_NOME },
      relations: ['acoes', 'acoes.funcionalidade'],
    });

    expect(adminPerfil?.roles).toContain('perfis:sync');
    expect(permissionsServiceMock.invalidateAll).toHaveBeenCalled();
  });

  it('should create perfil Administrador with sistema=true and all catalog roles including DADOS_SENSIVEIS', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    const perfilRepo = dataSource.getRepository(Perfil);
    const adminPerfil = await perfilRepo.findOne({
      where: { nome: ADMIN_PERFIL_NOME },
      relations: ['acoes', 'acoes.funcionalidade'],
    });

    expect(adminPerfil).toBeDefined();
    expect(adminPerfil?.sistema).toBe(true);
    expect(adminPerfil?.ativo).toBe(true);
    expect(adminPerfil?.roles).toEqual(
      expect.arrayContaining(['users:read', 'users:create', 'categorias:read']),
    );
    expect(adminPerfil?.roles).toContain(SENSITIVE_DATA_ROLE);
  });

  it('creates the numeric initial admin with a hashed password and no first-login change required', async () => {
    const senhaInicial = 'SenhaInicial123!';
    const service = createService({ ADMIN_PASSWORD: senhaInicial });
    await service.onApplicationBootstrap();

    const usuarioRepo = dataSource.getRepository(UsuarioOrmEntity);
    const adminUser = await usuarioRepo
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .leftJoinAndSelect('usuario.perfil', 'perfil')
      .leftJoinAndSelect('usuario.funcionario', 'funcionario')
      .leftJoinAndSelect('funcionario.pessoa', 'pessoa')
      .where('usuario.email = :email', { email: 'admin@ueg.br' })
      .getOne();

    expect(adminUser).toBeDefined();
    expect(adminUser?.id).toEqual(expect.any(Number));
    expect(adminUser?.idPerfil).toBe(2);
    expect(adminUser?.perfil.nome).toBe(ADMIN_PERFIL_NOME);
    expect(adminUser?.senhaTrocada).toBe(true);
    expect(adminUser?.senhaProvisoria).toBe(false);
    expect(adminUser?.funcionario.pessoa.nome).toBe('Administrador');
    expect(adminUser?.funcionario.pessoa.cpf).toBe('52998224725');
    expect(await bcrypt.compare(senhaInicial, adminUser!.senhaHash)).toBe(true);
  });

  it('should be idempotent when executed twice (no duplicate perfil or user)', async () => {
    const service = createService();
    await service.onApplicationBootstrap();
    await service.onApplicationBootstrap();

    const perfilRepo = dataSource.getRepository(Perfil);
    const usuarioRepo = dataSource.getRepository(UsuarioOrmEntity);

    const perfis = await perfilRepo.find({
      where: { nome: ADMIN_PERFIL_NOME },
    });
    const usuarios = await usuarioRepo.find({
      where: { email: 'admin@ueg.br' },
    });

    expect(perfis.length).toBe(1);
    expect(usuarios.length).toBe(1);
  });

  it('should re-sync Administrador roles when the catalog gains a new role', async () => {
    const service = createService();
    await service.onApplicationBootstrap();

    // Catalog gains a new role
    RolesCatalog.register('categorias:create');
    await service.onApplicationBootstrap();

    const perfilRepo = dataSource.getRepository(Perfil);
    const adminPerfil = await perfilRepo.findOne({
      where: { nome: ADMIN_PERFIL_NOME },
      relations: ['acoes', 'acoes.funcionalidade'],
    });

    expect(adminPerfil?.roles).toContain('categorias:create');
  });

  it('does not modify an existing initial admin', async () => {
    const senhaOriginal = 'SenhaOriginal123!';
    const service = createService({ ADMIN_PASSWORD: senhaOriginal });
    await service.onApplicationBootstrap();

    const usuarioRepo = dataSource.getRepository(UsuarioOrmEntity);
    const existing = await usuarioRepo
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .where('usuario.email = :email', { email: 'admin@ueg.br' })
      .getOne();

    const secondService = createService({ ADMIN_PASSWORD: 'OutraSenha123!' });
    await secondService.onApplicationBootstrap();

    const afterSecond = await usuarioRepo
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .where('usuario.email = :email', { email: 'admin@ueg.br' })
      .getOne();

    expect(afterSecond?.senhaHash).toBe(existing?.senhaHash);
  });

  it('requires installation credentials and profile data instead of hard-coded defaults', async () => {
    const service = createService({ ADMIN_PASSWORD: undefined });
    await expect(service.onApplicationBootstrap()).rejects.toThrow(
      'Configuração obrigatória ausente: ADMIN_PASSWORD',
    );
  });

  it('uses ADMIN_EMAIL when provided', async () => {
    const service = createService({ ADMIN_EMAIL: 'custom@ueg.br' });
    await service.onApplicationBootstrap();

    const usuarioRepo = dataSource.getRepository(UsuarioOrmEntity);
    const adminUser = await usuarioRepo.findOne({
      where: { email: 'custom@ueg.br' },
    });

    expect(adminUser).toBeDefined();
  });
});
