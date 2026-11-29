import { BaseEntity } from '../../base.entity';

export interface CrudRegistroLeituraPort<E extends BaseEntity> {
  buscarPorId(id: string): Promise<E | null>;
}

export const CRUD_REGISTRO_LEITURA_PORT = Symbol('CRUD_REGISTRO_LEITURA_PORT');
