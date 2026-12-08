import { Injectable, Logger } from '@nestjs/common';
import { RegistradorSincronizacaoPort } from '../../application/ports/registrador-sincronizacao.port';

@Injectable()
export class NestRegistradorSincronizacaoAdapter implements RegistradorSincronizacaoPort {
  private readonly logger = new Logger('RolesSyncService');

  log(mensagem: string): void {
    this.logger.log(mensagem);
  }
}
