import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LOG_AUDITORIA_PORT } from './application/ports/log-auditoria.port';
import { LOG_ACESSO_PORT } from './application/ports/log-acesso.port';
import { LOG_SISTEMA_PORT } from './application/ports/log-sistema.port';
import { RegistrarAcessoNegadoUseCase } from './application/use-cases/registrar-acesso-negado.use-case';
import { NestLogAuditoriaAdapter } from './infrastructure/adapters/nest-log-auditoria.adapter';
import { TypeOrmLogAcessoAdapter } from './infrastructure/adapters/typeorm-log-acesso.adapter';
import { NestLogSistemaAdapter } from './infrastructure/adapters/nest-log-sistema.adapter';
import { LogAcesso } from './infrastructure/entities/log-acesso.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([LogAcesso])],
  providers: [
    { provide: LOG_AUDITORIA_PORT, useClass: NestLogAuditoriaAdapter },
    { provide: LOG_ACESSO_PORT, useClass: TypeOrmLogAcessoAdapter },
    { provide: LOG_SISTEMA_PORT, useClass: NestLogSistemaAdapter },
    {
      provide: RegistrarAcessoNegadoUseCase,
      useFactory: (
        logAcesso: TypeOrmLogAcessoAdapter,
        logSistema: NestLogSistemaAdapter,
      ) => new RegistrarAcessoNegadoUseCase(logAcesso, logSistema),
      inject: [LOG_ACESSO_PORT, LOG_SISTEMA_PORT],
    },
  ],
  exports: [LOG_AUDITORIA_PORT, LOG_ACESSO_PORT, RegistrarAcessoNegadoUseCase],
})
export class AuditoriaModule {}
