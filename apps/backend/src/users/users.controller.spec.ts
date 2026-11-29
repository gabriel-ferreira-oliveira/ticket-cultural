import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../common/exceptions/business.exception';
import {
  MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
  SolicitarRecuperacaoSenhaAdministrativa,
} from '../auth/application/use-cases/solicitar-recuperacao-senha-administrativa.use-case';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  const userId = '22222222-2222-2222-2222-222222222222';
  let usersServiceMock: { findById: jest.Mock };
  let solicitarRecuperacaoMock: { executar: jest.Mock };
  let controller: UsersController;

  beforeEach(() => {
    usersServiceMock = {
      findById: jest.fn(),
    };
    solicitarRecuperacaoMock = {
      executar: jest.fn().mockResolvedValue({
        message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
      }),
    };

    controller = new UsersController(
      usersServiceMock as unknown as UsersService,
      solicitarRecuperacaoMock as unknown as SolicitarRecuperacaoSenhaAdministrativa,
    );
  });

  it('delega o reset administrativo ao caso de uso e retorna a mensagem', async () => {
    await expect(controller.resetPassword(userId)).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
    });
    expect(solicitarRecuperacaoMock.executar).toHaveBeenCalledWith(userId);
    expect(usersServiceMock.findById).not.toHaveBeenCalled();
  });

  it('propaga erros do caso de uso sem alteração', async () => {
    const erro = new BusinessException(
      'Não foi possível enviar o e-mail de recuperação',
      'EMAIL_SEND_FAILED',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    solicitarRecuperacaoMock.executar.mockRejectedValue(erro);

    await expect(controller.resetPassword(userId)).rejects.toBe(erro);
  });
});
