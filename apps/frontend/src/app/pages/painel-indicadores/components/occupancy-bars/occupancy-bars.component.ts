import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import type { EventOccupancy } from '@repo/utils';

@Component({
  selector: 'app-occupancy-bars',
  standalone: true,
  templateUrl: './occupancy-bars.component.html',
  styleUrl: './occupancy-bars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OccupancyBarsComponent {
  readonly events = input.required<EventOccupancy[]>();
  readonly limit = input(5);
  readonly eventSelected = output<string>();

  readonly visibleEvents = computed(() =>
    [...this.events()]
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
      .slice(0, this.limit()),
  );

  formatDate(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  }

  formatRate(value: number | null): string {
    return value === null
      ? '—'
      : `${value.toFixed(1).replace('.', ',')}%`;
  }

  barHeight(value: number | null): number {
    const percent = Math.min(100, Math.max(0, value ?? 0));
    return Math.max(2, percent * 2.1);
  }

  select(eventId: string): void {
    this.eventSelected.emit(eventId);
  }
}
