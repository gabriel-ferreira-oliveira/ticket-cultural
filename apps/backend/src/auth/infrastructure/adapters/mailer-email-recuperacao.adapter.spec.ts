import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { MailerService } from '../../../mailer/mailer.service';
import { MailerEmailRecuperacaoAdapter } from './mailer-email-recuperacao.adapter';

describe('MailerEmailRecuperacaoAdapter', () => {
  const sendPasswordResetCode = jest.fn();
  const mailerService = {
    sendPasswordResetCode,
  } as unknown as MailerService;
  const adapter = new MailerEmailRecuperacaoAdapter(mailerService);

  beforeEach(() => {
    sendPasswordResetCode.mockReset();
  });

  it('retorna enviado=true quando o mailer conclui', async () => {
    sendPasswordResetCode.mockResolvedValue(undefined);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).resolves.toEqual({
      enviado: true,
    });
    expect(sendPasswordResetCode).toHaveBeenCalledWith(
      'usuario@ueg.br',
      'token',
    );
  });

  it('retorna enviado=false com o erro quando o mailer falha com EMAIL_SEND_FAILED', async () => {
    const erro = new BusinessException(
      'NÃ£o foi possÃ­vel enviar o e-mail de recuperaÃ§Ã£o',
      'EMAIL_SEND_FAILED',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    sendPasswordResetCode.mockRejectedValue(erro);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).resolves.toEqual({
      enviado: false,
      erro,
    });
  });

  it('propaga outros erros do mailer', async () => {
    const erro = new Error('falha inesperada');
    sendPasswordResetCode.mockRejectedValue(erro);

    await expect(adapter.enviar('usuario@ueg.br', 'token')).rejects.toBe(erro);
  });
});

