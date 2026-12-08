export interface MascaraCrudPort<E extends object> {
  apply(entidade: E, roles: ReadonlySet<string>): E;
  applyMany(entidades: E[], roles: ReadonlySet<string>): E[];
}

export const MASCARA_CRUD_PORT = Symbol('MASCARA_CRUD_PORT');
