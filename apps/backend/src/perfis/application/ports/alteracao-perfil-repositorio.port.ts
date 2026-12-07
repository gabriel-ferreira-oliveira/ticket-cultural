import type { PerfilCodigo } from '../../domain/perfil-codigo';

export interface AlteracaoPerfilRepositorioPort {
  buscarPerfilDoUsuarioAtivo(usuarioId: number): Promise<PerfilCodigo | null>;
  contarAdministradoresAtivos(): Promise<number>;
  atualizarPerfil(usuarioId: number, perfil: PerfilCodigo): Promise<void>;
}

export const ALTERACAO_PERFIL_REPOSITORIO_PORT = Symbol(
  'ALTERACAO_PERFIL_REPOSITORIO_PORT',
);
