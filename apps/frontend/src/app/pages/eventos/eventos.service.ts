import { Injectable } from '@angular/core';
import { EventoDto } from '@repo/utils';
import { GenericCrudService } from '../../core/crud/generic-crud.service';

@Injectable({
  providedIn: 'root',
})
export class EventosService extends GenericCrudService<EventoDto> {
  constructor() {
    super('eventos');
  }
}
