import { UsersService } from '../../../users/users.service';
import { TypeOrmUsuarioAdministrativoAdapter } from './typeorm-usuario-administrativo.adapter';

describe('TypeOrmUsuarioAdministrativoAdapter', () => {
  const findById = jest.fn();
  const usersService = {
    findById,
  } as unknown as UsersService;
  const adapter = new TypeOrmUsuarioAdministrativoAdapter(usersService);

  const usuarioId = '22222222-2222-2222-2222-222222222222';

  beforeEach(() => {
    findById.mockReset();
  });

  it('busca o usuário no UsersService e retorna apenas id e e-mail', async () => {
    findById.mockResolvedValue({
      id: usuarioId,
      email: 'usuario@ueg.br',
      nome: 'Usuário',
      senha: 'hash',
    });

    await expect(adapter.buscarPorId(usuarioId)).resolves.toEqual({
      id: usuarioId,
      email: 'usuario@ueg.br',
    });
    expect(findById).toHaveBeenCalledWith(usuarioId);
  });

  it('propaga erros do UsersService sem alteração', async () => {
    const erro = new Error('Usuário não encontrado');
    findById.mockRejectedValue(erro);

    await expect(adapter.buscarPorId(usuarioId)).rejects.toBe(erro);
  });
});
