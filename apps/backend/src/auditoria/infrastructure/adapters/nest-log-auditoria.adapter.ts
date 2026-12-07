import { Injectable, Logger } from '@nestjs/common';
import type {
  LogAuditoriaPort,
  RegistroDeAuditoria,
} from '../../application/ports/log-auditoria.port';

@Injectable()
export class NestLogAuditoriaAdapter implements LogAuditoriaPort {
  private readonly logger = new Logger(NestLogAuditoriaAdapter.name);

  registrar(registro: RegistroDeAuditoria): Promise<void> {
    this.logger.log(JSON.stringify({ evento: 'AUDITORIA', ...registro }));
    return Promise.resolve();
  }
}
