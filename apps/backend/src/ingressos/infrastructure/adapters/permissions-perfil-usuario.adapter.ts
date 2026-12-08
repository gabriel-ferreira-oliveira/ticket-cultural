import { Injectable } from '@nestjs/common';
import { PermissionsService } from '../../../auth/permissions/permissions.service';
import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';
import { PerfilUsuarioPort } from '../../application/ports/perfil-usuario.port';

@Injectable()
export class PermissionsPerfilUsuarioAdapter implements PerfilUsuarioPort {
  constructor(private readonly permissions: PermissionsService) {}

  obterPerfil(usuarioId: number): Promise<PerfilCodigo | null> {
    return this.permissions.getPerfil(usuarioId);
  }
}
