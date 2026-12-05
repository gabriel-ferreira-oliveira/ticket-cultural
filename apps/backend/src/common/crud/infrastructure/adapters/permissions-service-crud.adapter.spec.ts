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

    await expect(adapter.obterRoles('usuario-1')).resolves.toBe(roles);
    expect(getEffectiveRoles).toHaveBeenCalledWith('usuario-1');
  });

  it('propaga erros do PermissionsService sem alteração', async () => {
    const erro = new Error('falha de banco');
    getEffectiveRoles.mockRejectedValue(erro);

    await expect(adapter.obterRoles('usuario-1')).rejects.toBe(erro);
  });
});
