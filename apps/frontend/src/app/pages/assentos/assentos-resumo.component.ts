import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import type { AssentoDto } from '@repo/utils';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import type { EventoResumo } from './eventos.service';

@Component({
  selector: 'app-assentos-resumo',
  standalone: true,
  imports: [ButtonComponent, DatePipe],
  templateUrl: './assentos-resumo.component.html',
  styleUrl: './assentos-resumo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentosResumoComponent {
  readonly total = input.required<number>();
  readonly totalSimples = input.required<number>();
  readonly totalCadeirantes = input.required<number>();
  readonly totalDuplos = input.required<number>();
  readonly evento = input<EventoResumo | null>(null);
  readonly selecionados = input<AssentoDto[]>([]);
  readonly podeCriar = input(false);
  readonly podeBloquear = input(false);
  readonly mostrarCadastroFisico = input(true);

  readonly bloquear = output<void>();
  readonly limpar = output<void>();
  readonly removerAssento = output<string>();
  readonly novo = output<void>();
  readonly sequencia = output<void>();

  readonly temSelecao = computed(() => this.selecionados().length > 0);
}
