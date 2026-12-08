import {
  AcaoSincronizacao,
  FuncionalidadeSincronizacao,
  PerfilSincronizacao,
} from '../../domain/sincronizacao-roles';

export interface SincronizacaoRolesRepositorioPort {
  listarAcoesAtivas(): Promise<AcaoSincronizacao[]>;
  removerAcao(acaoId: string): Promise<void>;
  listarFuncionalidadesAtivas(): Promise<FuncionalidadeSincronizacao[]>;
  removerFuncionalidade(funcionalidadeId: string): Promise<void>;
  criarFuncionalidade(nome: string): Promise<FuncionalidadeSincronizacao>;
  criarAcao(funcionalidadeId: string, acao: string): Promise<void>;
  buscarPerfilAdministrador(): Promise<PerfilSincronizacao | null>;
  criarPerfilAdministrador(acaoIds: string[]): Promise<void>;
  atualizarAcoesPerfil(perfilId: number, acaoIds: string[]): Promise<void>;
}
