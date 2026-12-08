import { Global, Module, OnModuleInit } from '@nestjs/common';
import { SENSITIVE_DATA_ROLE } from '@repo/utils';
import { PERMISSOES_USUARIO_PORT } from '../application/ports/permissoes-usuario.port';
import { PermissionsServiceUsuarioAdapter } from '../infrastructure/adapters/permissions-service-usuario.adapter';
import { PermissionsService } from './permissions.service';
import { RolesCatalog } from './roles-catalog';
import { AuditoriaModule } from '../../auditoria/auditoria.module';
import { RolesGuard } from '../guards/roles.guard';

@Global()
@Module({
  imports: [AuditoriaModule],
  providers: [
    RolesGuard,
    PermissionsService,
    {
      provide: PERMISSOES_USUARIO_PORT,
      useClass: PermissionsServiceUsuarioAdapter,
    },
  ],
  exports: [PermissionsService, PERMISSOES_USUARIO_PORT, RolesGuard],
})
export class PermissionsModule implements OnModuleInit {
  onModuleInit(): void {
    RolesCatalog.register(SENSITIVE_DATA_ROLE);
  }
}
