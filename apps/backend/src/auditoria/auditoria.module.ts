import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LOG_AUDITORIA_PORT } from './application/ports/log-auditoria.port';
import {
  LOG_ACESSO_PORT,
  type LogAcessoPort,
} from './application/ports/log-acesso.port';
import {
  LOG_ACESSO_CONSULTA_PORT,
  type LogAcessoConsultaPort,
} from './application/ports/log-acesso-consulta.port';
import { ConsultarLogsAcesso } from './application/use-cases/consultar-logs-acesso.use-case';
import { AuditoriaController } from './infrastructure/http/auditoria.controller';
import { LOG_SISTEMA_PORT } from './application/ports/log-sistema.port';
import { RegistrarAcessoNegadoUseCase } from './application/use-cases/registrar-acesso-negado.use-case';
import { NestLogAuditoriaAdapter } from './infrastructure/adapters/nest-log-auditoria.adapter';
import { TypeOrmLogAcessoAdapter } from './infrastructure/adapters/typeorm-log-acesso.adapter';
import { NestLogSistemaAdapter } from './infrastructure/adapters/nest-log-sistema.adapter';
import { LogAcesso } from './infrastructure/entities/log-acesso.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([LogAcesso])],
  controllers: [AuditoriaController],
  providers: [
    TypeOrmLogAcessoAdapter,
    { provide: LOG_AUDITORIA_PORT, useClass: NestLogAuditoriaAdapter },
    {
      provide: LOG_ACESSO_PORT,
      useExisting: TypeOrmLogAcessoAdapter,
    },
    {
      provide: LOG_ACESSO_CONSULTA_PORT,
      useExisting: TypeOrmLogAcessoAdapter,
    },
    { provide: LOG_SISTEMA_PORT, useClass: NestLogSistemaAdapter },
    {
      provide: RegistrarAcessoNegadoUseCase,
      useFactory: (
        logAcesso: LogAcessoPort,
        logSistema: NestLogSistemaAdapter,
      ) => new RegistrarAcessoNegadoUseCase(logAcesso, logSistema),
      inject: [LOG_ACESSO_PORT, LOG_SISTEMA_PORT],
    },
    {
      provide: ConsultarLogsAcesso,
      useFactory: (repositorio: LogAcessoConsultaPort) =>
        new ConsultarLogsAcesso(repositorio),
      inject: [LOG_ACESSO_CONSULTA_PORT],
    },
  ],
  exports: [
    LOG_AUDITORIA_PORT,
    LOG_ACESSO_PORT,
    LOG_SISTEMA_PORT,
    RegistrarAcessoNegadoUseCase,
    ConsultarLogsAcesso,
  ],
})
export class AuditoriaModule {}
