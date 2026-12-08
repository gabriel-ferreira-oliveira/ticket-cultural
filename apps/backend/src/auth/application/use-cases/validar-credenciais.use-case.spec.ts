import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { ValidarCredenciais } from './validar-credenciais.use-case';

describe('ValidarCredenciais', () => {
  let useCase: ValidarCredenciais;
  let usuarios: {
    buscarPorEmailComSenha: jest.Mock;
  };
  let comparadorSenha: {
    comparar: jest.Mock;
  };

  const usuario: UsuarioComSenha = {
    id: 1,
    email: 'test@test.com',
    nome: 'Test',
    ativo: true,
    senha: 'hashedPassword',
    exigeAlteracaoSenha: false,
  };

  beforeEach(() => {
    usuarios = {
      buscarPorEmailComSenha: jest.fn(),
    };
    comparadorSenha = {
      comparar: jest.fn(),
    };
    useCase = new ValidarCredenciais(usuarios, comparadorSenha);
  });

  it('lança CredenciaisInvalidasError quando o usuário não existe', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue(null);

    await expect(
      useCase.executar('test@test.com', '123456'),
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);
    expect(usuarios.buscarPorEmailComSenha).toHaveBeenCalledWith(
      'test@test.com',
    );
    expect(comparadorSenha.comparar).not.toHaveBeenCalled();
  });

  it('lança CredenciaisInvalidasError quando a senha não confere', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue(usuario);
    comparadorSenha.comparar.mockResolvedValue(false);

    await expect(
      useCase.executar('test@test.com', 'senha-errada'),
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);
    expect(comparadorSenha.comparar).toHaveBeenCalledWith(
      'senha-errada',
      'hashedPassword',
    );
  });

  it('lança UsuarioInativoError quando a senha confere mas a conta está inativa', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue({
      ...usuario,
      ativo: false,
    });
    comparadorSenha.comparar.mockResolvedValue(true);

    await expect(
      useCase.executar('test@test.com', '123456'),
    ).rejects.toBeInstanceOf(UsuarioInativoError);
  });

  it('retorna o usuário sem senha quando as credenciais são válidas', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue(usuario);
    comparadorSenha.comparar.mockResolvedValue(true);

    const resultado = await useCase.executar('test@test.com', '123456');

    expect(resultado).toEqual({
      id: 1,
      email: 'test@test.com',
      nome: 'Test',
      ativo: true,
      exigeAlteracaoSenha: false,
    });
    expect(resultado).not.toHaveProperty('senha');
  });

  it('preserva campos adicionais do usuário ao remover a senha', async () => {
    const usuarioComPerfis = {
      ...usuario,
      perfis: [{ id: 'perfil-1' }],
    } as UsuarioComSenha;
    usuarios.buscarPorEmailComSenha.mockResolvedValue(usuarioComPerfis);
    comparadorSenha.comparar.mockResolvedValue(true);

    const resultado = await useCase.executar('test@test.com', '123456');

    expect(resultado).toMatchObject({
      id: 1,
      perfis: [{ id: 'perfil-1' }],
    });
  });
});
