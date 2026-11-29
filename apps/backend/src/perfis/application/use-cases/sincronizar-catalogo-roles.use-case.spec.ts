import { ADMIN_PERFIL_NOME } from '@repo/utils';
import { RolesCatalog } from '../../../auth/permissions/roles-catalog';
import {
  AcaoSincronizacao,
  FuncionalidadeSincronizacao,
  PerfilSincronizacao,
} from '../../domain/sincronizacao-roles';
import { SincronizacaoRolesRepositorioPort } from '../ports/sincronizacao-roles-repositorio.port';
import { SincronizarCatalogoRoles } from './sincronizar-catalogo-roles.use-case';

describe('SincronizarCatalogoRoles', () => {
  let useCase: SincronizarCatalogoRoles;
  let funcionalidades: FuncionalidadeSincronizacao[];
  let acoes: AcaoSincronizacao[];
  let adminPerfil: PerfilSincronizacao | null;
  let nextId: number;
  let repositorio: SincronizacaoRolesRepositorioPort;
  let transacao: {
    executar: jest.Mock;
  };
  let cache: {
    invalidarTodas: jest.Mock;
  };
  let registrador: {
    log: jest.Mock;
  };

  const criarRepositorio = (): SincronizacaoRolesRepositorioPort => ({
    listarAcoesAtivas: jest.fn(() =>
      Promise.resolve(acoes.filter((acao) => acao.deletedAt === null)),
    ),
    removerAcao: jest.fn((acaoId: string) => {
      acoes = acoes.filter((acao) => acao.id !== acaoId);
      return Promise.resolve();
    }),
    listarFuncionalidadesAtivas: jest.fn(() =>
      Promise.resolve(
        funcionalidades.map((func) => ({
          ...func,
          acoes: acoes.filter((acao) => acao.funcionalidadeId === func.id),
        })),
      ),
    ),
    removerFuncionalidade: jest.fn((funcionalidadeId: string) => {
      funcionalidades = funcionalidades.filter(
        (func) => func.id !== funcionalidadeId,
      );
      return Promise.resolve();
    }),
    criarFuncionalidade: jest.fn((nome: string) => {
      const func: FuncionalidadeSincronizacao = {
        id: `func-${nextId++}`,
        nome,
        deletedAt: null,
        acoes: [],
      };
      funcionalidades.push(func);
      return Promise.resolve(func);
    }),
    criarAcao: jest.fn((funcionalidadeId: string, acao: string) => {
      const func = funcionalidades.find((f) => f.id === funcionalidadeId);
      acoes.push({
        id: `acao-${nextId++}`,
        acao,
        funcionalidadeId,
        funcionalidadeNome: func?.nome ?? '',
        deletedAt: null,
      });
      return Promise.resolve();
    }),
    buscarPerfilAdministrador: jest.fn(() => Promise.resolve(adminPerfil)),
    criarPerfilAdministrador: jest.fn((acaoIds: string[]) => {
      adminPerfil = {
        id: 'perfil-admin',
        nome: ADMIN_PERFIL_NOME,
        acaoIds,
      };
      return Promise.resolve();
    }),
    atualizarAcoesPerfil: jest.fn((perfilId: string, acaoIds: string[]) => {
      if (adminPerfil) {
        adminPerfil = { ...adminPerfil, id: perfilId, acaoIds };
      }
      return Promise.resolve();
    }),
  });

  beforeEach(() => {
    RolesCatalog.clearForTests();
    RolesCatalog.register('users:read');

    funcionalidades = [];
    acoes = [];
    adminPerfil = null;
    nextId = 1;
    repositorio = criarRepositorio();
    transacao = {
      executar: jest.fn(),
    };
    transacao.executar.mockImplementation(
      (
        trabalho: (repo: SincronizacaoRolesRepositorioPort) => Promise<unknown>,
      ) => trabalho(repositorio),
    );
    cache = {
      invalidarTodas: jest.fn(),
    };
    registrador = {
      log: jest.fn(),
    };
    useCase = new SincronizarCatalogoRoles(transacao, cache, registrador);
  });

  it('cria funcionalidades/ações faltantes e o perfil Administrador', async () => {
    RolesCatalog.register('users:create');

    await expect(useCase.executar()).resolves.toEqual({
      addedActions: 2,
      removedActions: 0,
      totalActiveActions: 2,
    });

    expect(funcionalidades.map((func) => func.nome)).toEqual(['users']);
    expect(
      acoes.map((acao) => `${acao.funcionalidadeNome}:${acao.acao}`).sort(),
    ).toEqual(['users:create', 'users:read']);
    expect(adminPerfil?.acaoIds).toHaveLength(2);
    expect(cache.invalidarTodas).toHaveBeenCalled();
    expect(registrador.log).toHaveBeenCalledWith(
      `Perfil "${ADMIN_PERFIL_NOME}" criado com sucesso.`,
    );
  });

  it('remove ações fora do catálogo e funcionalidades vazias, atualizando o perfil', async () => {
    funcionalidades = [
      {
        id: 'func-users',
        nome: 'users',
        deletedAt: null,
        acoes: [],
      },
      {
        id: 'func-legacy',
        nome: 'legacy',
        deletedAt: null,
        acoes: [],
      },
    ];
    acoes = [
      {
        id: 'acao-users-read',
        acao: 'read',
        funcionalidadeId: 'func-users',
        funcionalidadeNome: 'users',
        deletedAt: null,
      },
      {
        id: 'acao-users-obsolete',
        acao: 'obsolete',
        funcionalidadeId: 'func-users',
        funcionalidadeNome: 'users',
        deletedAt: null,
      },
      {
        id: 'acao-legacy',
        acao: 'read',
        funcionalidadeId: 'func-legacy',
        funcionalidadeNome: 'legacy',
        deletedAt: null,
      },
    ];
    adminPerfil = {
      id: 'perfil-admin',
      nome: ADMIN_PERFIL_NOME,
      acaoIds: ['acao-legacy'],
    };

    await expect(useCase.executar()).resolves.toEqual({
      addedActions: 0,
      removedActions: 2,
      totalActiveActions: 1,
    });

    expect(acoes.map((acao) => acao.id)).toEqual(['acao-users-read']);
    expect(funcionalidades.map((func) => func.id)).toEqual(['func-users']);
    expect(adminPerfil?.acaoIds).toEqual(['acao-users-read']);
    expect(cache.invalidarTodas).toHaveBeenCalled();
  });

  it('não invalida cache quando o catálogo já está sincronizado', async () => {
    funcionalidades = [
      {
        id: 'func-users',
        nome: 'users',
        deletedAt: null,
        acoes: [],
      },
    ];
    acoes = [
      {
        id: 'acao-users-read',
        acao: 'read',
        funcionalidadeId: 'func-users',
        funcionalidadeNome: 'users',
        deletedAt: null,
      },
    ];
    adminPerfil = {
      id: 'perfil-admin',
      nome: ADMIN_PERFIL_NOME,
      acaoIds: ['acao-users-read'],
    };

    await expect(useCase.executar()).resolves.toEqual({
      addedActions: 0,
      removedActions: 0,
      totalActiveActions: 1,
    });

    expect(cache.invalidarTodas).not.toHaveBeenCalled();
  });

  it('propaga erros da transação sem alteração', async () => {
    const erro = new Error('falha na transação');
    transacao.executar.mockRejectedValue(erro);

    await expect(useCase.executar()).rejects.toBe(erro);
  });
});
