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

    await expect(adapter.obterRolesEfetivas('usuario-1')).resolves.toBe(roles);
    expect(getEffectiveRoles).toHaveBeenCalledWith('usuario-1');
  });

  it('propaga erros do PermissionsService sem alteração', async () => {
    const erro = new Error('falha de banco');
    getEffectiveRoles.mockRejectedValue(erro);

    await expect(adapter.obterRolesEfetivas('usuario-1')).rejects.toBe(erro);
  });
});
