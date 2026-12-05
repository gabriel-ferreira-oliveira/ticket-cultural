import { PermissionsService } from '../../permissions/permissions.service';
import { PermissionsServiceUsuarioAdapter } from './permissions-service-usuario.adapter';

describe('PermissionsServiceUsuarioAdapter', () => {
  const getEffectiveRoles = jest.fn();
  const permissionsService = {
    getEffectiveRoles,
  } as unknown as PermissionsService;
  const adapter = new PermissionsServiceUsuarioAdapter(permissionsService);

  beforeEach(() => {
    getEffectiveRoles.mockReset();
  });

  it('delega a consulta ao PermissionsService preservando o id recebido', async () => {
    const roles = new Set(['categorias:read', 'users:read']);
    getEffectiveRoles.mockResolvedValue(roles);

    await expect(adapter.obterRolesEfetivas(7)).resolves.toBe(roles);
    expect(getEffectiveRoles.mock.calls).toEqual([[7]]);
  });

  it('propaga erros do PermissionsService sem alteração', async () => {
    const erro = new Error('falha de banco');
    getEffectiveRoles.mockRejectedValue(erro);

    await expect(adapter.obterRolesEfetivas(8)).rejects.toBe(erro);
  });
});
