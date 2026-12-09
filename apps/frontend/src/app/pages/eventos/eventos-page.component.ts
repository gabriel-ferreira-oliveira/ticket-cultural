import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EventoDto } from '@repo/utils';
import {
  CrudPageConfig,
  GenericCrudPageComponent,
} from '../../shared/components/crud/generic-crud-page.component';
import { EventoFormModalComponent } from './evento-form-modal.component';
import { EventosService } from './eventos.service';

@Component({
  selector: 'app-eventos-page',
  standalone: true,
  imports: [GenericCrudPageComponent],
  templateUrl: './eventos-page.component.html',
  styleUrl: './eventos-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventosPageComponent {
  private readonly eventosService = inject(EventosService);

  readonly pageConfig: CrudPageConfig<EventoDto> = {
    title: 'Gerenciamento de Eventos',
    subtitle: 'Cadastre e acompanhe os eventos culturais.',
    entityLabel: 'Evento',
    resource: 'eventos',
    displayField: 'titulo',
    deleteMode: 'soft',
    service: this.eventosService,
    customModalComponent: EventoFormModalComponent,
    columns: [
      {
        key: 'id_organizador',
        label: 'Organizador',
        type: 'text',
      },
      {
        key: 'titulo',
        label: 'Título',
        sortable: true,
        type: 'text',
      },
      {
        key: 'descricao',
        label: 'Descrição',
        type: 'text',
      },
      {
        key: 'data_horario_inicio',
        label: 'Início',
        sortable: true,
        type: 'datetime',
      },
      {
        key: 'data_horario_fim',
        label: 'Término',
        type: 'datetime',
      },
      {
        key: 'status',
        label: 'Status',
        type: 'text',
      },
    ],
  };
}
