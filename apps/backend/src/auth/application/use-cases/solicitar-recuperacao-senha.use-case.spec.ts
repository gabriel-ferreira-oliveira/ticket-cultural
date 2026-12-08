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
  let recuperacao: {
    invalidarAtivos: jest.Mock;
    criar: jest.Mock;
    buscarAtivo: jest.Mock;
    incrementarTentativas: jest.Mock;
    marcarUsado: jest.Mock;
  };
  let email: {
    enviar: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  beforeEach(() => {
    usuarios = {
      buscarPorEmail: jest.fn(),
      buscarPorEmailComSenha: jest.fn(),
      atualizarSenha: jest.fn(),
    };
    recuperacao = {
      invalidarAtivos: jest.fn().mockResolvedValue(undefined),
      criar: jest.fn().mockResolvedValue(undefined),
      buscarAtivo: jest.fn(),
      incrementarTentativas: jest.fn(),
      marcarUsado: jest.fn(),
    };
    email = {
      enviar: jest.fn().mockResolvedValue({ enviado: true }),
    };
    geradorHash = {
      gerar: jest.fn().mockResolvedValue('hash-codigo'),
      comparar: jest.fn(),
    };
    useCase = new SolicitarRecuperacaoSenha(
      usuarios,
      recuperacao,
      email,
      geradorHash,
    );
  });

  it('retorna a mensagem genérica sem gerar código quando o e-mail não existe', async () => {
    usuarios.buscarPorEmail.mockResolvedValue(null);

    await expect(useCase.executar('nao-existe@ueg.br')).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_GENERICA,
    });
    expect(recuperacao.criar).not.toHaveBeenCalled();
    expect(email.enviar).not.toHaveBeenCalled();
  });

  it('gera um código de 6 dígitos, persiste o hash e envia por e-mail', async () => {
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 42,
      email: 'usuario@ueg.br',
    });

    await expect(useCase.executar('usuario@ueg.br')).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_GENERICA,
    });

    expect(recuperacao.invalidarAtivos).toHaveBeenCalledWith(42);
    expect(geradorHash.gerar).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{6}$/),
    );
    expect(recuperacao.criar).toHaveBeenCalledWith(
      42,
      'hash-codigo',
      expect.any(Date),
    );
    expect(email.enviar).toHaveBeenCalledWith(
      'usuario@ueg.br',
      expect.stringMatching(/^\d{6}$/),
    );
  });

  it('invalida o código e propaga falha de envio', async () => {
    usuarios.buscarPorEmail.mockResolvedValue({
      id: 42,
      email: 'usuario@ueg.br',
    });
    const erro = new Error('falha de e-mail');
    email.enviar.mockResolvedValue({ enviado: false, erro });

    await expect(useCase.executar('usuario@ueg.br')).rejects.toBe(erro);
    expect(recuperacao.invalidarAtivos).toHaveBeenCalledTimes(2);
  });
});
