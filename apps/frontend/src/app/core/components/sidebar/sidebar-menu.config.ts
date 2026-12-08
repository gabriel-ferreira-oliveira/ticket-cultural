export type SidebarIconName =
  | 'home'
  | 'users'
  | 'shield'
  | 'folder'
  | 'layers'
  | 'seat'
  | 'ticket'
  | 'chart'
  | 'filter'
  | 'report'
  | 'logout'
  | 'settings';

export interface SidebarMenuItem {
  section?: string;
  unavailable?: boolean;
  /** Identificador único do item de menu */
  id: string;
  /** Título exibido no menu e no tooltip quando recolhido */
  label: string;
  /** Ícone do catálogo SidebarIconName */
  icon?: SidebarIconName;
  /** Rota Angular associada (opcional para grupos pai) */
  route?: string;
  /** Correspondência exata de rota para routerLinkActive */
  exact?: boolean;
  /** Lista de roles necessárias para visualizar o item (vazio = visível a qualquer autenticado) */
  roles?: string[];
  /** Estratégia de avaliação quando houver múltiplas roles (padrão: 'any') */
  roleMatch?: 'any' | 'all';
  /** Badge opcional exibido ao lado do rótulo */
  badge?: string;
  /** Subitens aninhados (pai e filhos) */
  children?: SidebarMenuItem[];
}

export const SIDEBAR_MENU_ITEMS: SidebarMenuItem[] = [
  {
    id: 'perfil',
    label: 'Perfil',
    section: 'Conta e acesso',
    icon: 'shield',
    route: '/perfil',
    exact: true,
  },
  {
    id: 'users',
    label: 'Usuários',
    icon: 'users',
    route: '/users',
    exact: true,
    roles: ['users:read'],
  },
  {
    id: 'dashboard',
    label: 'Painel de Indicadores',
    section: 'Análise',
    icon: 'chart',
    route: '/dashboard',
    exact: false,
    roles: ['dashboard:read'],
  },
  {
    id: 'teatro',
    label: 'Teatro',
    section: 'Gestão cultural',
    icon: 'seat',
    children: [
      {
        id: 'evento-ativo',
        label: 'Evento do Dia',
        icon: 'folder',
        route: '/evento-do-dia',
        exact: true,
        roles: ['eventos:ver-ativo'],
      },
      {
        id: 'eventos',
        label: 'Eventos',
        icon: 'folder',
        route: '/eventos',
        exact: true,
        roles: ['eventos:read'],
      },
      {
        id: 'assentos',
        label: 'Gerenciar assentos',
        icon: 'seat',
        route: '/assentos',
        exact: true,
        roles: ['assentos:read'],
      },
      {
        id: 'espectadores',
        label: 'Espectadores',
        icon: 'users',
        route: '/espectadores',
        exact: true,
        roles: ['espectadores:buscar'],
      },
      {
        id: 'tv-guiche',
        label: 'Guichê da TV (demo)',
        icon: 'seat',
        route: '/tv/guiche',
        exact: true,
        roles: ['assentos:read'],
      },
    ],
  },
  {
    id: 'bilheteria',
    label: 'Bilheteria',
    section: 'Bilheteria',
    icon: 'ticket',
    children: [
      {
        id: 'ingressos',
        label: 'Ingressos',
        icon: 'ticket',
        route: '/ingressos',
        exact: true,
        roles: ['ingressos:read'],
      },
      {
        id: 'emitir-ingresso',
        label: 'Emitir ingresso',
        icon: 'ticket',
        route: '/ingressos/emitir',
        exact: true,
        roles: ['ingressos:emitir'],
      },
    ],
  },
  {
    id: 'administracao',
    label: 'Administração',
    section: 'Administração',
    icon: 'settings',
    children: [
      {
        id: 'users',
        label: 'Usuários',
        icon: 'users',
        route: '/admin',
        exact: true,
        roles: ['users:read'],
      },
      {
        id: 'perfis',
        label: 'Perfis',
        icon: 'shield',
        route: '/perfis',
        exact: true,
        roles: ['perfis:read'],
      },
      {
        id: 'organizadores',
        label: 'Organizadores',
        icon: 'folder',
        route: '/organizadores',
        exact: true,
        roles: ['organizadores:read'],
      },
    ],
  },
];
