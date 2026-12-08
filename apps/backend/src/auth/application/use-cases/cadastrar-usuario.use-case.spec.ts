import { NovoUsuario, UsuarioCadastrado } from '../../domain/usuario-cadastro';
import { CadastrarUsuario } from './cadastrar-usuario.use-case';

describe('CadastrarUsuario', () => {
  let useCase: CadastrarUsuario;
  let cadastro: {
    registrar: jest.Mock;
  };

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
    cadastro = {
      registrar: jest.fn(),
    };
    useCase = new CadastrarUsuario(cadastro);
  });

  it('delega o cadastro à porta preservando os dados recebidos', async () => {
    cadastro.registrar.mockResolvedValue(cadastrado);

    await expect(useCase.executar(dados)).resolves.toBe(cadastrado);
    expect(cadastro.registrar).toHaveBeenCalledWith(dados);
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha de banco');
    cadastro.registrar.mockRejectedValue(erro);

    await expect(useCase.executar(dados)).rejects.toBe(erro);
  });
});
