import { UsersService } from '../../../users/users.service';
import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';
import { TypeOrmUsuarioRecuperacaoAdapter } from './typeorm-usuario-recuperacao.adapter';

describe('TypeOrmUsuarioRecuperacaoAdapter', () => {
  const findByEmail = jest.fn();
  const updatePassword = jest.fn();
  const usersService = {
    findByEmail,
    updatePassword,
  } as unknown as UsersService;
  const adapter = new TypeOrmUsuarioRecuperacaoAdapter(usersService);

  const usuario: UsuarioRecuperacao = {
    id: '1',
    email: 'usuario@ueg.br',
  };

  beforeEach(() => {
    findByEmail.mockReset();
    updatePassword.mockReset();
  });

  it('delega a busca por e-mail ao UsersService', async () => {
    findByEmail.mockResolvedValue(usuario);

    await expect(adapter.buscarPorEmail('usuario@ueg.br')).resolves.toBe(
      usuario,
    );
    expect(findByEmail).toHaveBeenCalledWith('usuario@ueg.br');
  });

  it('retorna null quando o usuário não existe', async () => {
    findByEmail.mockResolvedValue(null);

    await expect(adapter.buscarPorEmail('usuario@ueg.br')).resolves.toBeNull();
  });

  it('delega a atualização de senha ao UsersService', async () => {
    updatePassword.mockResolvedValue(undefined);

    await expect(
      adapter.atualizarSenha('1', 'hash-novo'),
    ).resolves.toBeUndefined();
    expect(updatePassword).toHaveBeenCalledWith('1', 'hash-novo');
  });
});
