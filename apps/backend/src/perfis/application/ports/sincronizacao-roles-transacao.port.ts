import { SincronizacaoRolesRepositorioPort } from './sincronizacao-roles-repositorio.port';

export interface SincronizacaoRolesTransacaoPort {
  executar<T>(
    trabalho: (repositorio: SincronizacaoRolesRepositorioPort) => Promise<T>,
  ): Promise<T>;
}

export const SINCRONIZACAO_ROLES_TRANSACAO_PORT = Symbol(
  'SINCRONIZACAO_ROLES_TRANSACAO_PORT',
);
