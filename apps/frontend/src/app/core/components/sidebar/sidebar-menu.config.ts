export type SidebarIconName =
  | 'home'
  | 'users'
  | 'shield'
  | 'folder'
  | 'layers'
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
  { id: 'eventos', label: 'Eventos', icon: 'folder', section: 'Gestão cultural', unavailable: true },
  { id: 'assentos', label: 'Assentos', icon: 'layers', unavailable: true },
  { id: 'dashboard', label: 'Painel de indicadores', icon: 'home', section: 'Análise', route: '/dashboard', exact: true },
];
