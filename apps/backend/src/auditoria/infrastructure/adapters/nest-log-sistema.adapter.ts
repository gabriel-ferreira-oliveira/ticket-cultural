import { Injectable, Logger } from '@nestjs/common';
import type {
  FalhaRegistroAcesso,
  LogSistemaPort,
} from '../../application/ports/log-sistema.port';

@Injectable()
export class NestLogSistemaAdapter implements LogSistemaPort {
  private readonly logger = new Logger(NestLogSistemaAdapter.name);

  registrarFalha(registro: FalhaRegistroAcesso): Promise<void> {
    this.logger.error(JSON.stringify(registro));
    return Promise.resolve();
  }
}
