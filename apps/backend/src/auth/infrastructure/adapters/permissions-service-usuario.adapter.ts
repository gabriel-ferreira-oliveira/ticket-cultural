import { Injectable } from '@nestjs/common';
import { PermissoesUsuarioPort } from '../../application/ports/permissoes-usuario.port';
import { PermissionsService } from '../../permissions/permissions.service';

@Injectable()
export class PermissionsServiceUsuarioAdapter implements PermissoesUsuarioPort {
  constructor(private readonly permissionsService: PermissionsService) {}

  obterRolesEfetivas(usuarioId: string): Promise<ReadonlySet<string>> {
    return this.permissionsService.getEffectiveRoles(usuarioId);
  }
}
