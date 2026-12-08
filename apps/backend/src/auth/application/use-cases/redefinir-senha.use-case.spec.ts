import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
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
    buscarPorEmailComSenha: jest.Mock;
    atualizarSenha: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  const senhaForte = 'NovaSenha@123';

  beforeEach(() => {
    tokens = {
      generateToken: jest.fn(),
      validateToken: jest.fn(),
      deleteToken: jest.fn(),
    };
    usuarios = {
      buscarPorEmail: jest.fn(),
      buscarPorEmailComSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    };
    geradorHash = {
      gerar: jest.fn(),
      comparar: jest.fn(),
    };
    useCase = new RedefinirSenha(tokens, usuarios, geradorHash);
  });

  it('lança SenhasNaoCoincidemError quando a confirmação difere', async () => {
    await expect(
      useCase.executar('token-123', senhaForte, 'OutraSenha@123'),
    ).rejects.toBeInstanceOf(SenhasNaoCoincidemError);

    expect(tokens.validateToken).not.toHaveBeenCalled();
  });

  it('lança SenhaFracaError quando a senha não atende à política', async () => {
    await expect(
      useCase.executar('token-123', 'fraca', 'fraca'),
    ).rejects.toBeInstanceOf(SenhaFracaError);

    expect(tokens.validateToken).not.toHaveBeenCalled();
  });

  it('lança TokenRecuperacaoInvalidoError quando o token não existe', async () => {
    tokens.validateToken.mockReturnValue(null);

    await expect(
      useCase.executar('token-invalido', senhaForte, senhaForte),
    ).rejects.toBeInstanceOf(TokenRecuperacaoInvalidoError);
    expect(usuarios.buscarPorEmailComSenha).not.toHaveBeenCalled();
    expect(geradorHash.gerar).not.toHaveBeenCalled();
  });

  it('retorna sucesso sem atualizar quando o usuário não existe mais', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmailComSenha.mockResolvedValue(null);

    await expect(
      useCase.executar('token-123', senhaForte, senhaForte),
    ).resolves.toEqual({
      message: MENSAGEM_SENHA_REDEFINIDA,
    });
    expect(usuarios.buscarPorEmailComSenha).toHaveBeenCalledWith(
      'usuario@ueg.br',
    );
    expect(geradorHash.gerar).not.toHaveBeenCalled();
    expect(usuarios.atualizarSenha).not.toHaveBeenCalled();
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });

  it('lança NovaSenhaIgualSenhaAnteriorError quando a nova senha repete a atual', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmailComSenha.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(true);

    await expect(
      useCase.executar('token-123', senhaForte, senhaForte),
    ).rejects.toBeInstanceOf(NovaSenhaIgualSenhaAnteriorError);
    expect(geradorHash.gerar).not.toHaveBeenCalled();
    expect(usuarios.atualizarSenha).not.toHaveBeenCalled();
  });

  it('gera o hash, atualiza a senha e consome o token', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmailComSenha.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(false);
    geradorHash.gerar.mockResolvedValue('hash-novo');

    await expect(
      useCase.executar('token-123', senhaForte, senhaForte),
    ).resolves.toEqual({
      message: MENSAGEM_SENHA_REDEFINIDA,
    });
    expect(geradorHash.comparar).toHaveBeenCalledWith(
      senhaForte,
      'hash-atual',
    );
    expect(geradorHash.gerar).toHaveBeenCalledWith(senhaForte);
    expect(usuarios.atualizarSenha).toHaveBeenCalledWith(1, 'hash-novo');
    expect(tokens.deleteToken).toHaveBeenCalledWith('token-123');
  });

  it('propaga falha de atualização sem consumir o token', async () => {
    tokens.validateToken.mockReturnValue('usuario@ueg.br');
    usuarios.buscarPorEmailComSenha.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(false);
    geradorHash.gerar.mockResolvedValue('hash-novo');
    const erro = new Error('falha de banco');
    usuarios.atualizarSenha.mockRejectedValue(erro);

    await expect(
      useCase.executar('token-123', senhaForte, senhaForte),
    ).rejects.toBe(erro);
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });
});
