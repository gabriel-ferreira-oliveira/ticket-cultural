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
  /** Roles que ocultam este item quando presentes (ex.: evita duplicar atalho somente leitura para quem já opera a tela ativa) */
  excludeRoles?: string[];
  /** Estratégia de avaliação quando houver múltiplas roles (padrão: 'any') */
  roleMatch?: 'any' | 'all';
  /** Badge opcional exibido ao lado do rótulo */
  badge?: string;
  /** Subitens aninhados (pai e filhos) */
  children?: SidebarMenuItem[];
}

export const SIDEBAR_MENU_ITEMS: SidebarMenuItem[] = [
  {
    id: 'bilheteria',
    label: 'Bilheteria',
    section: 'Operação',
    icon: 'ticket',
    route: '/ingressos/emitir',
    exact: true,
    roles: ['ingressos:emitir'],
  },
  {
    id: 'evento-ativo',
    label: 'Evento do Dia',
    section: 'Operação',
    icon: 'folder',
    route: '/evento-do-dia',
    exact: true,
    roles: ['eventos:ver-ativo'],
    excludeRoles: ['ingressos:emitir'],
  },
  {
    id: 'eventos',
    label: 'Eventos',
    section: 'Operação',
    icon: 'folder',
    route: '/eventos',
    exact: true,
    roles: ['eventos:read'],
  },
  {
    id: 'ingressos',
    label: 'Ingressos',
    section: 'Operação',
    icon: 'ticket',
    route: '/ingressos',
    exact: true,
    roles: ['ingressos:read'],
  },
  {
    id: 'estrutura-teatro',
    label: 'Estrutura do Teatro',
    section: 'Teatro',
    icon: 'seat',
    route: '/estrutura-teatro',
    exact: true,
    roles: ['assentos:create', 'assentos:update'],
    roleMatch: 'any',
  },
  {
    id: 'espectadores',
    label: 'Espectadores',
    section: 'Teatro',
    icon: 'users',
    route: '/espectadores',
    exact: true,
    roles: ['espectadores:buscar'],
  },
  {
    id: 'tv-guiche',
    label: 'Guichê da TV (demo)',
    section: 'Teatro',
    icon: 'seat',
    route: '/tv/guiche',
    exact: true,
    roles: ['assentos:read'],
  },
  {
    id: 'dashboard',
    label: 'Painel de Indicadores',
    section: 'Análise',
    icon: 'chart',
    roles: ['dashboard:read'],
    children: [
      {
        id: 'dashboard-overview',
        label: 'Visão geral',
        icon: 'chart',
        route: '/dashboard',
        exact: true,
        roles: ['dashboard:read'],
      },
      {
        id: 'dashboard-filtros',
        label: 'Filtrar e comparar',
        icon: 'filter',
        route: '/dashboard/filtros',
        exact: true,
        roles: ['dashboard:read'],
      },
      {
        id: 'dashboard-relatorio',
        label: 'Gerar relatório',
        icon: 'report',
        route: '/dashboard/relatorio',
        exact: true,
        roles: ['dashboard:read'],
      },
    ],
  },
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
    section: 'Conta e acesso',
    icon: 'users',
    route: '/users',
    exact: true,
    roles: ['users:read'],
  },
];
