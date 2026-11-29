import { Global, Module } from '@nestjs/common';
import { CRUD_PERMISSOES_PORT } from './application/ports/crud-permissoes.port';
import { MASCARA_CRUD_PORT } from './application/ports/mascara-crud.port';
import { PermissionsServiceCrudAdapter } from './infrastructure/adapters/permissions-service-crud.adapter';
import { TransactionRunner } from './transaction-runner';
import { MaskService } from './masking/mask.service';
import { CrudDeps } from './crud.service';

@Global()
@Module({
  providers: [
    TransactionRunner,
    MaskService,
    CrudDeps,
    {
      provide: MASCARA_CRUD_PORT,
      useExisting: MaskService,
    },
    {
      provide: CRUD_PERMISSOES_PORT,
      useClass: PermissionsServiceCrudAdapter,
    },
  ],
  exports: [
    TransactionRunner,
    MaskService,
    CrudDeps,
    MASCARA_CRUD_PORT,
    CRUD_PERMISSOES_PORT,
  ],
})
export class CrudModule {}
