import type { PermissaoRF007 } from '../../perfis/domain/matriz-permissoes-rf007';
import { PERMISSOES_RF007 } from '../../perfis/domain/matriz-permissoes-rf007';

const PERMISSAO_POR_ROLE: Readonly<Record<string, PermissaoRF007>> = {
  'assentos:read': 'assentos:consultar-mapa',
  'users:create': 'usuarios:cadastrar',
  'users:read': 'usuarios:visualizar',
  'users:update': 'usuarios:editar-qualquer',
  'users:update-self': 'usuarios:editar-proprio',
  'users:delete': 'usuarios:desabilitar',
  'users:activate': 'usuarios:desabilitar',
  'users:reset-password': 'usuarios:cadastrar',
  'perfis:create': 'permissoes:gerenciar',
  'perfis:read': 'permissoes:gerenciar',
  'perfis:update': 'permissoes:gerenciar',
  'perfis:delete': 'permissoes:gerenciar',
  'perfis:sync': 'permissoes:gerenciar',
  'global:dados-sensiveis': 'permissoes:gerenciar',
  'ingressos:read': 'ingressos:emitir',
  'ingressos:create': 'ingressos:emitir',
  'ingressos:update': 'ingressos:cancelar',
  'ingressos:delete': 'ingressos:cancelar',
};

export function permissaoCorrespondente(role: string): PermissaoRF007 | null {
  if ((PERMISSOES_RF007 as readonly string[]).includes(role)) {
    return role as PermissaoRF007;
  }

  return PERMISSAO_POR_ROLE[role] ?? null;
}
