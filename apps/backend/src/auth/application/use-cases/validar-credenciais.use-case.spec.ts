import { ContaBloqueadaError } from '../../domain/errors/conta-bloqueada.error';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { ValidarCredenciais } from './validar-credenciais.use-case';

describe('ValidarCredenciais', () => {
  let useCase: ValidarCredenciais;
  let usuarios: {
    buscarPorEmailComSenha: jest.Mock;
    registrarFalhaLogin: jest.Mock;
    limparFalhasLogin: jest.Mock;
  };
  let comparadorSenha: {
    comparar: jest.Mock;
  };
  let logAcesso: {
    registrarEvento: jest.Mock;
    registrarAcessoNegado: jest.Mock;
  };

  const usuario: UsuarioComSenha = {
    id: 1,
    email: 'test@test.com',
    nome: 'Test',
    ativo: true,
    senha: 'hashedPassword',
    exigeAlteracaoSenha: false,
    tentativasFalhas: 0,
    bloqueadoAte: null,
  };

  beforeEach(() => {
    usuarios = {
      buscarPorEmailComSenha: jest.fn(),
      registrarFalhaLogin: jest.fn().mockResolvedValue({
        tentativas: 1,
        bloqueadoAte: null,
      }),
      limparFalhasLogin: jest.fn().mockResolvedValue(undefined),
    };
    comparadorSenha = {
      comparar: jest.fn(),
    };
    logAcesso = {
      registrarEvento: jest.fn().mockResolvedValue(undefined),
      registrarAcessoNegado: jest.fn().mockResolvedValue(undefined),
    };
    useCase = new ValidarCredenciais(usuarios, comparadorSenha, logAcesso);
  });

  it('lança CredenciaisInvalidasError e registra falha quando o usuário não existe', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue(null);

    await expect(
      useCase.executar('test@test.com', '123456'),
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);
    expect(usuarios.buscarPorEmailComSenha).toHaveBeenCalledWith(
      'test@test.com',
    );
    expect(comparadorSenha.comparar).not.toHaveBeenCalled();
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@test.com',
        evento: 'LOGIN_FALHA',
      }),
    );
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
    expect(usuarios.registrarFalhaLogin).toHaveBeenCalledWith('test@test.com');
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'LOGIN_FALHA', usuarioId: 1 }),
    );
  });

  it('bloqueia na quinta falha consecutiva', async () => {
    const bloqueadoAte = new Date(Date.now() + 10 * 60 * 1000);
    usuarios.buscarPorEmailComSenha.mockResolvedValue(usuario);
    usuarios.registrarFalhaLogin.mockResolvedValue({
      tentativas: 5,
      bloqueadoAte,
    });
    comparadorSenha.comparar.mockResolvedValue(false);

    await expect(
      useCase.executar('test@test.com', 'senha-errada'),
    ).rejects.toBeInstanceOf(ContaBloqueadaError);
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'LOGIN_BLOQUEADO' }),
    );
  });

  it('não compara a senha enquanto a conta está bloqueada', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue({
      ...usuario,
      bloqueadoAte: new Date(Date.now() + 5 * 60 * 1000),
    });

    await expect(
      useCase.executar('test@test.com', '123456'),
    ).rejects.toBeInstanceOf(ContaBloqueadaError);
    expect(comparadorSenha.comparar).not.toHaveBeenCalled();
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'LOGIN_BLOQUEADO' }),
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
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'LOGIN_INATIVO' }),
    );
  });

  it('retorna o usuário sem senha e limpa falhas quando as credenciais são válidas', async () => {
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
    expect(usuarios.limparFalhasLogin).toHaveBeenCalledWith(1);
    expect(logAcesso.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({ evento: 'LOGIN_SUCESSO', usuarioId: 1 }),
    );
    expect(resultado).not.toHaveProperty('senha');
    expect(resultado).not.toHaveProperty('tentativasFalhas');
    expect(resultado).not.toHaveProperty('bloqueadoAte');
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
