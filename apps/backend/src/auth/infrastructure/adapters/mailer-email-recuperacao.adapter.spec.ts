import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { MailerService } from '../../../mailer/mailer.service';
import { MailerEmailRecuperacaoAdapter } from './mailer-email-recuperacao.adapter';

describe('MailerEmailRecuperacaoAdapter', () => {
  const sendPasswordResetEmail = jest.fn();
  const mailerService = {
    sendPasswordResetEmail,
  } as unknown as MailerService;
  const adapter = new MailerEmailRecuperacaoAdapter(mailerService);

  beforeEach(() => {
    sendPasswordResetEmail.mockReset();
  });

  it('retorna enviado=true quando o mailer conclui', async () => {
    sendPasswordResetEmail.mockResolvedValue(undefined);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).resolves.toEqual({
      enviado: true,
    });
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(
      'usuario@ueg.br',
      'token',
    );
  });

  it('retorna enviado=false com o erro quando o mailer falha com EMAIL_SEND_FAILED', async () => {
    const erro = new BusinessException(
      'Não foi possível enviar o e-mail de recuperação',
      'EMAIL_SEND_FAILED',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    sendPasswordResetEmail.mockRejectedValue(erro);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).resolves.toEqual({
      enviado: false,
      erro,
    });
  });

  it('propaga outros erros do mailer', async () => {
    const erro = new Error('falha inesperada');
    sendPasswordResetEmail.mockRejectedValue(erro);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).rejects.toBe(erro);
  });
});
