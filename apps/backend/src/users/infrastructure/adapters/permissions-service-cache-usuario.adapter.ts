import { Injectable } from '@nestjs/common';
import { PermissionsService } from '../../../auth/permissions/permissions.service';
import type { CachePermissoesUsuarioPort } from '../../../perfis/application/ports/cache-permissoes-usuario.port';

@Injectable()
export class PermissionsServiceCacheUsuarioAdapter implements CachePermissoesUsuarioPort {
  constructor(private readonly permissionsService: PermissionsService) {}

  invalidarUsuario(usuarioId: number): void {
    this.permissionsService.invalidate(usuarioId);
  }
}
