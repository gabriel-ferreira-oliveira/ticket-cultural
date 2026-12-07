import { Injectable, Logger } from '@nestjs/common';
import type {
  LogAcessoPort,
  RegistroAcessoNegado,
} from '../../application/ports/log-acesso.port';

@Injectable()
export class NestLogAcessoAdapter implements LogAcessoPort {
  private readonly logger = new Logger(NestLogAcessoAdapter.name);

  registrarAcessoNegado(registro: RegistroAcessoNegado): Promise<void> {
    this.logger.warn(JSON.stringify({ evento: 'ACESSO_NEGADO', ...registro }));
    return Promise.resolve();
  }
}
