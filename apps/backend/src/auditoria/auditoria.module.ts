import { Module, Global } from '@nestjs/common';
import { LOG_AUDITORIA_PORT } from './application/ports/log-auditoria.port';
import { LOG_ACESSO_PORT } from './application/ports/log-acesso.port';
import { LOG_SISTEMA_PORT } from './application/ports/log-sistema.port';
import { RegistrarAcessoNegadoUseCase } from './application/use-cases/registrar-acesso-negado.use-case';
import { NestLogAuditoriaAdapter } from './infrastructure/adapters/nest-log-auditoria.adapter';
import { NestLogAcessoAdapter } from './infrastructure/adapters/nest-log-acesso.adapter';
import { NestLogSistemaAdapter } from './infrastructure/adapters/nest-log-sistema.adapter';

@Global()
@Module({
  providers: [
    { provide: LOG_AUDITORIA_PORT, useClass: NestLogAuditoriaAdapter },
    { provide: LOG_ACESSO_PORT, useClass: NestLogAcessoAdapter },
    { provide: LOG_SISTEMA_PORT, useClass: NestLogSistemaAdapter },
    {
      provide: RegistrarAcessoNegadoUseCase,
      useFactory: (
        logAcesso: NestLogAcessoAdapter,
        logSistema: NestLogSistemaAdapter,
      ) => new RegistrarAcessoNegadoUseCase(logAcesso, logSistema),
      inject: [LOG_ACESSO_PORT, LOG_SISTEMA_PORT],
    },
  ],
  exports: [LOG_AUDITORIA_PORT, RegistrarAcessoNegadoUseCase],
})
export class AuditoriaModule {}
