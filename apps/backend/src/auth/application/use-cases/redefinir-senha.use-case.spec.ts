import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
import {
  MENSAGEM_SENHA_REDEFINIDA,
  RedefinirSenha,
} from './redefinir-senha.use-case';

describe('RedefinirSenha', () => {
  let useCase: RedefinirSenha;
  let tokens: {
    generateToken: jest.Mock;
    validateToken: jest.Mock;
    deleteToken: jest.Mock;
  };
  let usuarios: {
    buscarPorEmail: jest.Mock;
    atualizarSenha: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  beforeEach(() => {
    tokens = {
      generateToken: jest.fn(),
      validateToken: jest.fn(),
      deleteToken: jest.fn(),
    };
    usuarios = {
      buscarPorEmail: jest.fn(),
      atualizarSenha: jest.fn(),
    };
    geradorHash = {
      gerar: jest.fn(),
      comparar: jest.fn(),
    };
    useCase = new RedefinirSenha(tokens, usuarios, geradorHash);
  });

  it('lança TokenRecuperacaoInvalidoError quando o token não existe', async () => {
    tokens.validateToken.mockReturnValue(null);

    await expect(
      useCase.executar('token-invalido', 'novaSenha123'),
    ).rejects.toBeInstanceOf(TokenRecuperacaoInvalidoError);
    expect(usuarios.buscarPorEmail).not.toHaveBeenCalled();
    expect(geradorHash.gerar).not.toHaveBeenCalled();
  });

  it('retorna sucesso sem atualizar quando o usuário não existe mais', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmail.mockResolvedValue(null);

    await expect(
      useCase.executar('token-123', 'novaSenha123'),
    ).resolves.toEqual({
      message: MENSAGEM_SENHA_REDEFINIDA,
    });
    expect(usuarios.buscarPorEmail).toHaveBeenCalledWith('usuario@ueg.br');
    expect(geradorHash.gerar).not.toHaveBeenCalled();
    expect(usuarios.atualizarSenha).not.toHaveBeenCalled();
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });

  it('gera o hash, atualiza a senha e consome o token', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
    });
    geradorHash.gerar.mockResolvedValue('hash-novo');

    await expect(
      useCase.executar('token-123', 'novaSenha123'),
    ).resolves.toEqual({
      message: MENSAGEM_SENHA_REDEFINIDA,
    });
    expect(geradorHash.gerar).toHaveBeenCalledWith('novaSenha123');
    expect(usuarios.atualizarSenha).toHaveBeenCalledWith(1, 'hash-novo');
    expect(tokens.deleteToken).toHaveBeenCalledWith('token-123');
  });

  it('propaga falha de atualização sem consumir o token', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
    });
    geradorHash.gerar.mockResolvedValue('hash-novo');
    const erro = new Error('falha de banco');
    usuarios.atualizarSenha.mockRejectedValue(erro);

    await expect(useCase.executar('token-123', 'novaSenha123')).rejects.toBe(
      erro,
    );
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });
});
