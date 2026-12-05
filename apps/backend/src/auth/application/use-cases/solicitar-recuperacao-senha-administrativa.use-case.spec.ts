import { BusinessException } from '../../../common/exceptions/business.exception';
import {
  MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
  SolicitarRecuperacaoSenhaAdministrativa,
} from './solicitar-recuperacao-senha-administrativa.use-case';

describe('SolicitarRecuperacaoSenhaAdministrativa', () => {
  let useCase: SolicitarRecuperacaoSenhaAdministrativa;
  let usuarios: {
    buscarPorId: jest.Mock;
  };
  let tokens: {
    generateToken: jest.Mock;
    validateToken: jest.Mock;
    deleteToken: jest.Mock;
  };
  let email: {
    enviar: jest.Mock;
  };

  const usuarioId = '22222222-2222-2222-2222-222222222222';
  const usuario = { id: usuarioId, email: 'usuario@ueg.br' };

  beforeEach(() => {
    usuarios = {
      buscarPorId: jest.fn(),
    };
    tokens = {
      generateToken: jest.fn().mockReturnValue('token-123'),
      validateToken: jest.fn(),
      deleteToken: jest.fn(),
    };
    email = {
      enviar: jest.fn().mockResolvedValue({ enviado: true }),
    };
    useCase = new SolicitarRecuperacaoSenhaAdministrativa(
      usuarios,
      tokens,
      email,
    );
  });

  it('busca o usuário, gera o token e envia o e-mail, retornando a mensagem', async () => {
    usuarios.buscarPorId.mockResolvedValue(usuario);

    await expect(useCase.executar(usuarioId)).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
    });
    expect(usuarios.buscarPorId).toHaveBeenCalledWith(usuarioId);
    expect(tokens.generateToken).toHaveBeenCalledWith('usuario@ueg.br');
    expect(email.enviar).toHaveBeenCalledWith('usuario@ueg.br', 'token-123');
  });

  it('propaga USER_NOT_FOUND sem gerar token nem enviar e-mail', async () => {
    const erro = new BusinessException(
      'Usuário não encontrado',
      'USER_NOT_FOUND',
      404,
    );
    usuarios.buscarPorId.mockRejectedValue(erro);

    await expect(useCase.executar(usuarioId)).rejects.toBe(erro);
    expect(tokens.generateToken).not.toHaveBeenCalled();
    expect(email.enviar).not.toHaveBeenCalled();
  });

  it('propaga EMAIL_SEND_FAILED sem remover o token', async () => {
    const erro = new BusinessException(
      'Não foi possível enviar o e-mail de recuperação',
      'EMAIL_SEND_FAILED',
      503,
    );
    usuarios.buscarPorId.mockResolvedValue(usuario);
    email.enviar.mockResolvedValue({ enviado: false, erro });

    await expect(useCase.executar(usuarioId)).rejects.toBe(erro);
    expect(tokens.deleteToken).not.toHaveBeenCalled();
  });
});
