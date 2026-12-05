import { UsersService } from '../../../users/users.service';
import { NovoUsuario, UsuarioCadastrado } from '../../domain/usuario-cadastro';
import { TypeOrmCadastroUsuarioAdapter } from './typeorm-cadastro-usuario.adapter';

describe('TypeOrmCadastroUsuarioAdapter', () => {
  const registerSelf = jest.fn();
  const usersService = {
    registerSelf,
  } as unknown as UsersService;
  const adapter = new TypeOrmCadastroUsuarioAdapter(usersService);

  const dados: NovoUsuario = {
    email: 'novo@ueg.br',
    nome: 'Novo Usuario',
    senha: 'senha123',
  };

  const cadastrado: UsuarioCadastrado = {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'novo@ueg.br',
    nome: 'Novo Usuario',
    ativo: false,
  };

  beforeEach(() => {
    registerSelf.mockReset();
  });

  it('delega o cadastro ao UsersService preservando os dados recebidos', async () => {
    registerSelf.mockResolvedValue(cadastrado);

    await expect(adapter.registrar(dados)).resolves.toBe(cadastrado);
    expect(registerSelf).toHaveBeenCalledWith(dados);
  });

  it('propaga erros do UsersService sem alteração', async () => {
    const erro = new Error('falha de banco');
    registerSelf.mockRejectedValue(erro);

    await expect(adapter.registrar(dados)).rejects.toBe(erro);
  });
});
