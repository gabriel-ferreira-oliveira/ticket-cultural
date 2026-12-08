import {
  MENSAGEM_RECUPERACAO_GENERICA,
  SolicitarRecuperacaoSenha,
} from './solicitar-recuperacao-senha.use-case';

describe('SolicitarRecuperacaoSenha', () => {
  let useCase: SolicitarRecuperacaoSenha;
  let usuarios: {
    buscarPorEmail: jest.Mock;
    buscarPorEmailComSenha: jest.Mock;
    atualizarSenha: jest.Mock;
  };
  let tokens: {
    generateToken: jest.Mock;
    validateToken: jest.Mock;
    deleteToken: jest.Mock;
  };
  let email: {
    enviar: jest.Mock;
  };

  beforeEach(() => {
    usuarios = {
      buscarPorEmail: jest.fn(),
      buscarPorEmailComSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    };
    tokens = {
      generateToken: jest.fn().mockReturnValue('token-123'),
      validateToken: jest.fn(),
      deleteToken: jest.fn(),
    };
    email = {
      enviar: jest.fn().mockResolvedValue({ enviado: true }),
    };
    useCase = new SolicitarRecuperacaoSenha(usuarios, tokens, email);
  });

  it('retorna a mensagem genérica sem gerar token quando o e-mail não existe', async () => {
    usuarios.buscarPorEmail.mockResolvedValue(null);

    await expect(useCase.executar('nao-existe@ueg.br')).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_GENERICA,
    });
    expect(usuarios.buscarPorEmail).toHaveBeenCalledWith('nao-existe@ueg.br');
    expect(tokens.generateToken).not.toHaveBeenCalled();
    expect(email.enviar).not.toHaveBeenCalled();
  });

  it('gera o token e envia o e-mail quando o usuário existe', async () => {
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
    });

    await expect(useCase.executar('usuario@ueg.br')).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_GENERICA,
    });
    expect(tokens.generateToken).toHaveBeenCalledWith('usuario@ueg.br');
    expect(email.enviar).toHaveBeenCalledWith('usuario@ueg.br', 'token-123');
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });

  it('remove o token e propaga o erro quando o envio falha', async () => {
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
    });
    const erro = new Error('Não foi possível enviar o e-mail de recuperação');
    email.enviar.mockResolvedValue({ enviado: false, erro });

    await expect(useCase.executar('usuario@ueg.br')).rejects.toBe(erro);
    expect(tokens.deleteToken).toHaveBeenCalledWith('token-123');
  });

  it('propaga erros inesperados do envio sem remover o token', async () => {
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 1,
      email: 'usuario@ueg.br',
    });
    const erro = new Error('falha inesperada');
    email.enviar.mockRejectedValue(erro);

    await expect(useCase.executar('usuario@ueg.br')).rejects.toBe(erro);
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });
});
