import type { PerfilCodigo } from './perfil-codigo';

export const PERMISSOES_RF007 = [
  'auth:login',
  'auth:recuperar-senha',
  'auth:logout',
  'usuarios:cadastrar',
  'usuarios:editar-qualquer',
  'usuarios:editar-proprio',
  'usuarios:visualizar',
  'usuarios:desabilitar',
  'permissoes:gerenciar',
  'indicadores:visualizar',
  'ingressos:emitir',
  'ingressos:reimprimir',
  'ingressos:cancelar',
  'ingressos:trocar-assento',
  'assentos:consultar-mapa',
  'assentos:reservar',
  'assentos:ocupacao',
  'assentos:cadastrar',
  'assentos:alterar-remover',
  'assentos:bloquear',
  'eventos:cadastrar',
  'eventos:editar',
  'eventos:excluir',
  'eventos:cancelar-desabilitar',
  'eventos:configurar-janelas',
  'eventos:listar-todos',
  'eventos:ver-ativo',
  'espectadores:cadastrar',
  'espectadores:editar',
  'espectadores:desabilitar',
  'espectadores:buscar',
  'espectadores:listar',
  'lgpd:atender-direitos',
  'organizadores:manter',
  'organizadores:create',
  'organizadores:read',
  'organizadores:update',
  'organizadores:delete',
  'organizadores:activate',
  'categorias:manter',
  'logs:consultar',
] as const;

export type PermissaoRF007 = (typeof PERMISSOES_RF007)[number];

const PERMISSOES_FUNCIONARIO = [
  'auth:login',
  'auth:recuperar-senha',
  'auth:logout',
  'usuarios:editar-proprio',
  'usuarios:visualizar',
  'ingressos:emitir',
  'ingressos:reimprimir',
  'ingressos:cancelar',
  'ingressos:trocar-assento',
  'assentos:consultar-mapa',
  'assentos:reservar',
  'assentos:ocupacao',
  'eventos:ver-ativo',
  'espectadores:cadastrar',
  'espectadores:editar',
  'espectadores:buscar',
] as const satisfies readonly PermissaoRF007[];

export function perfilPode(
  perfil: PerfilCodigo,
  permissao: PermissaoRF007,
): boolean {
  if (perfil === 2) {
    return true;
  }

  return PERMISSOES_FUNCIONARIO.some((item) => item === permissao);
}

export function permissoesDoPerfil(
  perfil: PerfilCodigo,
): readonly PermissaoRF007[] {
  return perfil === 2 ? PERMISSOES_RF007 : PERMISSOES_FUNCIONARIO;
}
