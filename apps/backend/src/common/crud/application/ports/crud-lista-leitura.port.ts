import { CrudEntity } from '../../base.entity';
import { ParsedQuery } from '../../crud-query';

export interface ResultadoListaCrud<E extends CrudEntity> {
  items: E[];
  total: number;
}

export interface CrudListaLeituraPort<E extends CrudEntity> {
  listar(consulta: ParsedQuery): Promise<ResultadoListaCrud<E>>;
}

export const CRUD_LISTA_LEITURA_PORT = Symbol('CRUD_LISTA_LEITURA_PORT');
