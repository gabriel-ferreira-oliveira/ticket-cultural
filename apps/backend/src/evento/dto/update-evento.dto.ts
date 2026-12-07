import { createUpdateDto } from '../../common/crud/create-update-dto';
import { CreateEventoDto } from './create-evento.dto';

export class UpdateEventoDto extends createUpdateDto(CreateEventoDto) {}
