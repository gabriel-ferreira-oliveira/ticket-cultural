import { Injectable } from '@nestjs/common';
import { PermissionsService } from '../../../../auth/permissions/permissions.service';
import { CrudPermissoesPort } from '../../application/ports/crud-permissoes.port';

@Injectable()
export class PermissionsServiceCrudAdapter implements CrudPermissoesPort {
  constructor(private readonly permissionsService: PermissionsService) {}

  obterRoles(usuarioId: string): Promise<ReadonlySet<string>> {
    return this.permissionsService.getEffectiveRoles(usuarioId);
  }
}
