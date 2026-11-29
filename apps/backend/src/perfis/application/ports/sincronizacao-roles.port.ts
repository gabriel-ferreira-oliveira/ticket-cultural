import { ResultadoSincronizacaoRoles } from '../../domain/resultado-sincronizacao-roles';

export interface SincronizacaoRolesPort {
  sincronizar(): Promise<ResultadoSincronizacaoRoles>;
}

export const SINCRONIZACAO_ROLES_PORT = Symbol('SINCRONIZACAO_ROLES_PORT');
