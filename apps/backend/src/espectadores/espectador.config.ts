import { CrudConfig } from '../common/crud/crud.types';
import {
  AtualizarEspectadorDto,
  CriarEspectadorDto,
} from './dto/espectador.dto';
import { EspectadorEntity } from './entities/espectador.entity';

export const espectadorCrudConfig: CrudConfig<
  EspectadorEntity,
  CriarEspectadorDto,
  AtualizarEspectadorDto
> = {
  resource: 'espectadores',
  entity: EspectadorEntity,
  createDto: CriarEspectadorDto,
  updateDto: AtualizarEspectadorDto,
  relations: ['pessoa'],
  deleteMode: 'soft',
  idType: 'integer',
};
