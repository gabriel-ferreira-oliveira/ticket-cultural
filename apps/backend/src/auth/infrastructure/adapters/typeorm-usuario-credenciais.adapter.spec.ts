import { UsersService } from '../../../users/users.service';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { TypeOrmUsuarioCredenciaisAdapter } from './typeorm-usuario-credenciais.adapter';

describe('TypeOrmUsuarioCredenciaisAdapter', () => {
  const findByEmailWithPassword = jest.fn();
  const usersService = {
    findByEmailWithPassword,
  } as unknown as UsersService;
  const adapter = new TypeOrmUsuarioCredenciaisAdapter(usersService);

  const usuario: UsuarioComSenha = {
    id: '1',
    email: 'test@test.com',
    nome: 'Test',
    ativo: true,
    senha: 'hashedPassword',
  };

  beforeEach(() => {
    findByEmailWithPassword.mockReset();
  });

  it('delega a busca ao UsersService preservando o e-mail recebido', async () => {
    findByEmailWithPassword.mockResolvedValue(usuario);

    await expect(
      adapter.buscarPorEmailComSenha(' test@test.com '),
    ).resolves.toBe(usuario);
    expect(findByEmailWithPassword).toHaveBeenCalledWith(' test@test.com ');
  });

  it('retorna null quando o usuário não existe', async () => {
    findByEmailWithPassword.mockResolvedValue(null);

    await expect(
      adapter.buscarPorEmailComSenha('test@test.com'),
    ).resolves.toBeNull();
  });
});
