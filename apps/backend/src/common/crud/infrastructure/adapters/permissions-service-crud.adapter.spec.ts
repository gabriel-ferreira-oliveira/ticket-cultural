import { PermissionsService } from '../../../../auth/permissions/permissions.service';
import { PermissionsServiceCrudAdapter } from './permissions-service-crud.adapter';

describe('PermissionsServiceCrudAdapter', () => {
  const getEffectiveRoles = jest.fn();
  const permissionsService = {
    getEffectiveRoles,
  } as unknown as PermissionsService;
  const adapter = new PermissionsServiceCrudAdapter(permissionsService);

  beforeEach(() => {
    getEffectiveRoles.mockReset();
  });

  it('delega a consulta de roles ao PermissionsService', async () => {
    const roles = new Set(['categorias:read', 'users:read']);
    getEffectiveRoles.mockResolvedValue(roles);

    await expect(adapter.obterRoles(7)).resolves.toBe(roles);
    expect(getEffectiveRoles.mock.calls).toEqual([[7]]);
  });

  it('propaga erros do PermissionsService sem alteração', async () => {
    const erro = new Error('falha de banco');
    getEffectiveRoles.mockRejectedValue(erro);

    await expect(adapter.obterRoles(8)).rejects.toBe(erro);
  });
});
