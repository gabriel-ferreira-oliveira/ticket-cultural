import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsuarioOrmEntity } from '../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { RolesCatalog } from './roles-catalog';
import { perfilPode } from '../../perfis/domain/matriz-permissoes-rf007';
import type { PerfilCodigo } from '../../perfis/domain/perfil-codigo';
import { permissaoCorrespondente } from './role-rf007.mapper';

export const PERMISSIONS_CACHE_TTL_MS = 300_000;

interface CacheEntry {
  roles: ReadonlySet<string>;
  expiresAt: number;
}

@Injectable()
export class PermissionsService {
  private readonly cache = new Map<number, CacheEntry>();

  constructor(private readonly dataSource: DataSource) {}

  public async getEffectiveRoles(userId: number): Promise<ReadonlySet<string>> {
    const now = Date.now();
    const cached = this.cache.get(userId);
    if (cached && cached.expiresAt > now) {
      return cached.roles;
    }

    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .findOne({
        where: { id: userId },
        relations: ['perfil'],
      });

    if (
      !usuario ||
      usuario.deletedAt ||
      !usuario.perfil?.ativo ||
      usuario.perfil.deletedAt
    ) {
      const emptySet = new Set<string>();
      this.cache.set(userId, {
        roles: emptySet,
        expiresAt: now + PERMISSIONS_CACHE_TTL_MS,
      });
      return emptySet;
    }

    const effective = new Set<string>();
    const codigoPerfil: PerfilCodigo | null =
      usuario.idPerfil === 1 || usuario.idPerfil === 2
        ? usuario.idPerfil
        : null;

    if (codigoPerfil !== null) {
      for (const role of RolesCatalog.all()) {
        if (codigoPerfil === 2) {
          effective.add(role);
          continue;
        }
        const permissao = permissaoCorrespondente(role);
        if (permissao && perfilPode(codigoPerfil, permissao)) {
          effective.add(role);
        }
      }
    }

    this.cache.set(userId, {
      roles: effective,
      expiresAt: now + PERMISSIONS_CACHE_TTL_MS,
    });
    return effective;
  }

  public invalidate(userId: number | string): void {
    if (typeof userId !== 'number') {
      return;
    }
    this.cache.delete(userId);
  }

  public invalidateAll(): void {
    this.cache.clear();
  }
}
