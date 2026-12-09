import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EventoDto } from '@repo/utils';
import {
  CrudPageConfig,
  GenericCrudPageComponent,
} from '../../shared/components/crud/generic-crud-page.component';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { UiCardMenuComponent } from '../../shared/components/ui/card-menu/ui-card-menu.component';
import { EventoFormModalComponent } from './evento-form-modal.component';
import { EventosService } from './eventos.service';

const MESES_CURTOS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

function pad2(valor: number): string {
  return String(valor).padStart(2, '0');
}

@Component({
  selector: 'app-eventos-page',
  standalone: true,
  imports: [GenericCrudPageComponent, BadgeComponent, UiCardMenuComponent],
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
    cardGridClass: 'grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch',
    service: this.eventosService,
    customModalComponent: EventoFormModalComponent,
    columns: [
      { key: 'titulo', label: 'Título', sortable: true, type: 'text' },
      { key: 'data_horario_inicio', label: 'Início', sortable: true, type: 'datetime' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
  };

  obterDiaMes(iso: string): { dia: string; mes: string } {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) {
      return { dia: '--', mes: '---' };
    }
    return {
      dia: pad2(data.getDate()),
      mes: MESES_CURTOS[data.getMonth()] ?? '---',
    };
  }

  formatarHorario(inicioIso: string, fimIso: string): string {
    const inicio = new Date(inicioIso);
    const fim = new Date(fimIso);
    if (Number.isNaN(inicio.getTime())) {
      return 'Horário não informado';
    }
    const horaInicio = `${pad2(inicio.getHours())}:${pad2(inicio.getMinutes())}`;
    if (Number.isNaN(fim.getTime())) {
      return horaInicio;
    }
    const horaFim = `${pad2(fim.getHours())}:${pad2(fim.getMinutes())}`;
    const mesmoDia =
      inicio.getFullYear() === fim.getFullYear() &&
      inicio.getMonth() === fim.getMonth() &&
      inicio.getDate() === fim.getDate();
    if (mesmoDia) {
      return `${horaInicio} – ${horaFim}`;
    }
    return `${horaInicio} até ${pad2(fim.getDate())}/${pad2(fim.getMonth() + 1)} ${horaFim}`;
  }

  formatarJanelaBilheteria(evento: EventoDto): string {
    if (
      evento.status.toLowerCase().includes('encerrad') ||
      evento.status.toLowerCase().includes('cancelad')
    ) {
      return `Evento ${evento.status.toLowerCase()}`;
    }
    const inicio = new Date(evento.data_horario_inicio);
    if (Number.isNaN(inicio.getTime())) {
      return 'Bilheteria conforme programação';
    }
    const abre = new Date(
      inicio.getTime() - evento.antecedencia_emissao_hora * 3_600_000,
    );
    const fechaTolerancia = new Date(
      inicio.getTime() + evento.tempo_tolerancia * 60_000,
    );
    const fim = new Date(evento.data_horario_fim);
    const fecha =
      !Number.isNaN(fim.getTime()) &&
      fim.getTime() > inicio.getTime() &&
      fim.getTime() < fechaTolerancia.getTime()
        ? fim
        : fechaTolerancia;
    return `Bilheteria: ${pad2(abre.getHours())}:${pad2(abre.getMinutes())} às ${pad2(fecha.getHours())}:${pad2(fecha.getMinutes())}`;
  }

  obterOrganizadorSigla(evento: EventoDto): string | null {
    return evento.organizador?.sigla?.trim() || null;
  }

  obterOrganizadorNome(evento: EventoDto): string {
    return evento.organizador?.nome?.trim() || 'Organizador vinculado';
  }

  obterStatusVariant(
    status: string,
  ): 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'info' {
    const normalizado = status.trim().toLowerCase();
    if (normalizado.includes('andamento') || normalizado.includes('ativo')) {
      return 'success';
    }
    if (normalizado.includes('cancel') || normalizado.includes('desabilit')) {
      return 'destructive';
    }
    if (normalizado.includes('encerr') || normalizado.includes('finaliz')) {
      return 'secondary';
    }
    return 'info';
  }
}
