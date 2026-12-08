import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import { BusinessException } from '../common/exceptions/business.exception';
import { MailerService } from './mailer.service';

interface TransporterStub {
  sendMail: jest.Mock;
}

function createConfigService(values: Record<string, string>): ConfigService {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

describe('MailerService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('converte falha do SMTP em BusinessException EMAIL_SEND_FAILED', async () => {
    const service = new MailerService(
      createConfigService({ EMAIL_DISABLED: 'false' }),
    );
    const transporter: TransporterStub = {
      sendMail: jest.fn().mockRejectedValue(new Error('SMTP indisponível')),
    };
    (service as unknown as { transporter: TransporterStub }).transporter =
      transporter;

    let caught: unknown;
    try {
      await service.sendPasswordResetEmail('usuario@ueg.br', 'token');
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(BusinessException);
    const businessError = caught as BusinessException;
    expect(businessError.code).toBe('EMAIL_SEND_FAILED');
    expect(businessError.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
  });

  it('converte falha da simulação de e-mail em BusinessException EMAIL_SEND_FAILED', async () => {
    const service = new MailerService(
      createConfigService({
        EMAIL_DISABLED: 'true',
        EMAIL_SIMULATION_FILE: 'simulated_emails.log',
      }),
    );
    jest
      .spyOn(fs.promises, 'appendFile')
      .mockRejectedValueOnce(new Error('disco cheio'));

    let caught: unknown;
    try {
      await service.sendPasswordResetEmail('usuario@ueg.br', 'token');
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(BusinessException);
    const businessError = caught as BusinessException;
    expect(businessError.code).toBe('EMAIL_SEND_FAILED');
    expect(businessError.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
  });

  it('gera link para a rota de redefinição do frontend e normaliza a URL', async () => {
    const service = new MailerService(
      createConfigService({
        EMAIL_DISABLED: 'true',
        EMAIL_SIMULATION_FILE: 'simulated_emails.log',
        FRONTEND_URL: 'http://localhost:4200///',
      }),
    );
    const appendFile = jest
      .spyOn(fs.promises, 'appendFile')
      .mockResolvedValue(undefined);

    await service.sendPasswordResetEmail('usuario@ueg.br', 'token com /');

    expect(appendFile.mock.calls[0][1]).toContain(
      'http://localhost:4200/reset-password?token=token%20com%20%2F',
    );
  });
});
