import { Injectable } from '@nestjs/common';
import { SincronizacaoRolesPort } from '../../application/ports/sincronizacao-roles.port';
import { ResultadoSincronizacaoRoles } from '../../domain/resultado-sincronizacao-roles';
import { RolesSyncService } from '../../roles-sync.service';

@Injectable()
export class RolesSyncServiceAdapter implements SincronizacaoRolesPort {
  constructor(private readonly rolesSyncService: RolesSyncService) {}

  sincronizar(): Promise<ResultadoSincronizacaoRoles> {
    return this.rolesSyncService.sync();
  }
}
