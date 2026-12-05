import { CrudEntity } from '../../base.entity';
import { CrudEscritaPort } from './crud-escrita.port';
import { CrudLeituraPort } from './crud-leitura.port';

export interface CrudControllerPort<
  E extends CrudEntity,
  C extends object,
  U extends { version: number },
>
  extends CrudEscritaPort<E, C, U>, CrudLeituraPort<E> {}
