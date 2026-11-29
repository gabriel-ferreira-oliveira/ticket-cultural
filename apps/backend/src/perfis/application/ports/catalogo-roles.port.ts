import { FuncionalidadeCatalogo } from '../../domain/catalogo-roles';

export interface CatalogoRolesPort {
  listar(): Promise<FuncionalidadeCatalogo[]>;
}

export const CATALOGO_ROLES_PORT = Symbol('CATALOGO_ROLES_PORT');
