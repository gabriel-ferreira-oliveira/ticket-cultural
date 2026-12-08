import { CrudEntity } from '../../base.entity';
import { CrudId } from '../../crud.types';

export interface CrudRegistroLeituraPort<E extends CrudEntity> {
  buscarPorId(id: CrudId): Promise<E | null>;
}

export const CRUD_REGISTRO_LEITURA_PORT = Symbol('CRUD_REGISTRO_LEITURA_PORT');
