import { Injectable } from '@nestjs/common';
import { PermissionsService } from '../../../auth/permissions/permissions.service';
import { CachePermissoesPort } from '../../application/ports/cache-permissoes.port';

@Injectable()
export class PermissionsServiceCacheAdapter implements CachePermissoesPort {
  constructor(private readonly permissionsService: PermissionsService) {}

  invalidarTodas(): void {
    this.permissionsService.invalidateAll();
  }
}
