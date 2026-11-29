import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../common/exceptions/business.exception';
import { RecoveryService } from '../auth/infrastructure/recovery.service';
import { MailerService } from '../mailer/mailer.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  const userId = '22222222-2222-2222-2222-222222222222';
  let usersServiceMock: { findById: jest.Mock };
  let recoveryServiceMock: { generateToken: jest.Mock };
  let mailerServiceMock: { sendPasswordResetEmail: jest.Mock };
  let controller: UsersController;

  beforeEach(() => {
    usersServiceMock = {
      findById: jest.fn().mockResolvedValue({
        id: userId,
        email: 'usuario@ueg.br',
      }),
    };
    recoveryServiceMock = {
      generateToken: jest.fn().mockReturnValue('token-123'),
    };
    mailerServiceMock = {
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    };

    controller = new UsersController(
      usersServiceMock as unknown as UsersService,
      recoveryServiceMock as unknown as RecoveryService,
      mailerServiceMock as unknown as MailerService,
    );
  });

  it('envia o e-mail de recuperação e retorna a mensagem de sucesso', async () => {
    await expect(controller.resetPassword(userId)).resolves.toEqual({
      message: 'E-mail de recuperação de senha enviado com sucesso.',
    });
    expect(usersServiceMock.findById).toHaveBeenCalledWith(userId);
    expect(recoveryServiceMock.generateToken).toHaveBeenCalledWith(
      'usuario@ueg.br',
    );
    expect(mailerServiceMock.sendPasswordResetEmail).toHaveBeenCalledWith(
      'usuario@ueg.br',
      'token-123',
    );
  });

  it('propaga EMAIL_SEND_FAILED quando o mailer falha', async () => {
    const mailerError = new BusinessException(
      'Não foi possível enviar o e-mail de recuperação',
      'EMAIL_SEND_FAILED',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    mailerServiceMock.sendPasswordResetEmail.mockRejectedValue(mailerError);

    await expect(controller.resetPassword(userId)).rejects.toBe(mailerError);
  });
});
