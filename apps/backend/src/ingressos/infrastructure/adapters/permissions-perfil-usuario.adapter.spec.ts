import { PermissionsService } from '../../../auth/permissions/permissions.service';
import { PermissionsPerfilUsuarioAdapter } from './permissions-perfil-usuario.adapter';

describe('PermissionsPerfilUsuarioAdapter', () => {
  it('delega a consulta de perfil ao PermissionsService', async () => {
    const getPerfil = jest.fn().mockResolvedValue(2);
    const adapter = new PermissionsPerfilUsuarioAdapter({
      getPerfil,
    } as unknown as PermissionsService);

    await expect(adapter.obterPerfil(10)).resolves.toBe(2);
    expect(getPerfil).toHaveBeenCalledWith(10);
  });

  it('retorna null quando o serviço não encontra o perfil', async () => {
    const getPerfil = jest.fn().mockResolvedValue(null);
    const adapter = new PermissionsPerfilUsuarioAdapter({
      getPerfil,
    } as unknown as PermissionsService);

    await expect(adapter.obterPerfil(11)).resolves.toBeNull();
  });
});
