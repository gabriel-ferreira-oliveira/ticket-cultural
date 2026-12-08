import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';

export interface PerfilUsuarioPort {
  obterPerfil(usuarioId: number): Promise<PerfilCodigo | null>;
}

export const PERFIL_USUARIO_PORT = Symbol('PERFIL_USUARIO_PORT');
