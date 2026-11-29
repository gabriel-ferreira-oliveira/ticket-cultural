import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RolesCatalogController } from './roles-catalog.controller';
import { RolesCatalog } from '../auth/permissions/roles-catalog';
import { OPERATION_KEY } from '../auth/permissions/operation.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ConsultarCatalogoRoles } from './application/use-cases/consultar-catalogo-roles.use-case';
import { SincronizarCatalogoRoles } from './application/use-cases/sincronizar-catalogo-roles.use-case';
import { FuncionalidadeCatalogo } from './domain/catalogo-roles';

describe('RolesCatalogController', () => {
  let controller: RolesCatalogController;
  let consultarCatalogoRolesMock: { executar: jest.Mock };
  let sincronizarCatalogoRolesMock: { executar: jest.Mock };

  const funcionalidades: FuncionalidadeCatalogo[] = [
    {
      id: 'f-perfis',
      nome: 'perfis',
      acoes: [
        { id: 'a-perfis-create', acao: 'create', role: 'perfis:create' },
        { id: 'a-perfis-read', acao: 'read', role: 'perfis:read' },
      ],
    },
    {
      id: 'f-users',
      nome: 'users',
      acoes: [{ id: 'a-users-read', acao: 'read', role: 'users:read' }],
    },
  ];

  beforeEach(() => {
    RolesCatalog.clearForTests();
    RolesCatalog.register('perfis:create');
    RolesCatalog.register('perfis:read');
    RolesCatalog.register('users:read');

    consultarCatalogoRolesMock = {
      executar: jest.fn().mockResolvedValue({ funcionalidades }),
    };
    sincronizarCatalogoRolesMock = {
      executar: jest.fn().mockResolvedValue({
        addedActions: 2,
        removedActions: 0,
        totalActiveActions: 3,
      }),
    };

    controller = new RolesCatalogController(
      consultarCatalogoRolesMock as unknown as ConsultarCatalogoRoles,
      sincronizarCatalogoRolesMock as unknown as SincronizarCatalogoRoles,
    );
  });

  it('GET /roles delega ao caso de uso e retorna o catálogo agrupado', async () => {
    const result = await controller.getRoles();

    expect(result).toEqual({ funcionalidades });
    expect(consultarCatalogoRolesMock.executar).toHaveBeenCalledWith();
  });

  it('GET /roles should require perfis:read and apply JwtAuthGuard and RolesGuard', () => {
    const reflector = new Reflector();
    const handler = Reflect.get(
      RolesCatalogController.prototype,
      'getRoles',
    ) as () => unknown;

    const operation = reflector.get<string>(OPERATION_KEY, handler);
    expect(operation).toBe('perfis:read');

    const guards = Reflect.getMetadata(GUARDS_METADATA, handler) as unknown[];
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(RolesGuard);
  });

  it('POST /roles/sync should require perfis:sync, apply guards and invoke SincronizarCatalogoRoles.executar()', async () => {
    const reflector = new Reflector();
    const handler = Reflect.get(
      RolesCatalogController.prototype,
      'syncRoles',
    ) as () => unknown;

    const operation = reflector.get<string>(OPERATION_KEY, handler);
    expect(operation).toBe('perfis:sync');

    const guards = Reflect.getMetadata(GUARDS_METADATA, handler) as unknown[];
    expect(guards).toContain(JwtAuthGuard);
    expect(guards).toContain(RolesGuard);

    const result = await controller.syncRoles();
    expect(sincronizarCatalogoRolesMock.executar).toHaveBeenCalledWith();
    expect(result).toEqual({
      addedActions: 2,
      removedActions: 0,
      totalActiveActions: 3,
    });
  });
});
