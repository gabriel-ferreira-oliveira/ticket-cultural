export type SidebarIconName =
  | 'home'
  | 'users'
  | 'shield'
  | 'folder'
  | 'layers'
  | 'seat'
  | 'chart'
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
    id: 'users', label: 'Usuários', icon: 'users', route: '/users', exact: true, roles: ['users:read'],
  },
  {
    
    id: 'dashboard',
    label: 'Painel de Indicadores',
    icon: 'chart',
    route: '/dashboard',
    exact: false,
    roles: ['dashboard:read'],
  },
  {
    id: 'catalogo',
    label: 'Catálogo',
    icon: 'layers',
    children: [
      {
        id: 'filmes',
        label: 'Filmes',
        icon: 'film',
        route: '/filmes',
        exact: true,
        roles: ['filmes:read'],
      },
      {
        id: 'categorias',
        label: 'Categorias',
        icon: 'tag',
        route: '/categorias',
        exact: true,
        roles: ['categorias:read'],
      },
    ],
  },
  {
    id: 'teatro',
    label: 'Teatro',
    icon: 'seat',
    children: [
      {
        id: 'assentos',
        label: 'Gerenciar assentos',
        icon: 'seat',
        route: '/assentos',
        exact: true,
        roles: ['assentos:read'],
      },
    ],
  },
  {
    id: 'administracao',
    label: 'Administração',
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
    ],
  },
  { id: 'eventos', label: 'Eventos', icon: 'folder', section: 'Gestão cultural', unavailable: true },
  { id: 'assentos', label: 'Assentos', icon: 'layers', unavailable: true },
  { id: 'dashboard', label: 'Painel de indicadores', icon: 'home', section: 'Análise', route: '/dashboard', exact: true },
];
