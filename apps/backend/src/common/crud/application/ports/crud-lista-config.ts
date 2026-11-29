import { BaseEntity } from '../../base.entity';
import { CrudQueryConfig } from '../../crud-query';
import { Type } from '../../crud.types';

export interface CrudListaConfig<E extends BaseEntity> extends CrudQueryConfig {
  entity: Type<E>;
}
