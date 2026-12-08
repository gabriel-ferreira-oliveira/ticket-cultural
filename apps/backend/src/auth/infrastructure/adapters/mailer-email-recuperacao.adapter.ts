import { Injectable } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { MailerService } from '../../../mailer/mailer.service';
import {
  EmailRecuperacaoPort,
  ResultadoEnvioEmail,
} from '../../application/ports/email-recuperacao.port';

@Injectable()
export class MailerEmailRecuperacaoAdapter implements EmailRecuperacaoPort {
  constructor(private readonly mailerService: MailerService) {}

  async enviar(email: string, codigo: string): Promise<ResultadoEnvioEmail> {
    try {
      await this.mailerService.sendPasswordResetCode(email, codigo);
      return { enviado: true };
    } catch (erro) {
      if (
        erro instanceof BusinessException &&
        erro.code === 'EMAIL_SEND_FAILED'
      ) {
        return { enviado: false, erro };
      }
      throw erro;
    }
  }
}
