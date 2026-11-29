import { BaseEntity } from '../../base.entity';
import { CrudQueryConfig } from '../../crud-query';
import { Type } from '../../crud.types';

export interface CrudLeituraConfig<
  E extends BaseEntity,
> extends CrudQueryConfig {
  resource: string;
  entity: Type<E>;
  createDto: Type<object>;
  updateDto: Type<object>;
}
