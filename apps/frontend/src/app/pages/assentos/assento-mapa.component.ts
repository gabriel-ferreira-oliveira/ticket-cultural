import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import type {
  LayoutAssentoDto,
  SituacaoNoEvento,
} from '@repo/utils';

export interface AssentoMapaView {
  layout: LayoutAssentoDto;
  assentoId: string | null;
  situacao: SituacaoNoEvento;
  bloqueioId: string | null;
}

export interface CliqueAssentoMapa {
  assento: AssentoMapaView;
  shift: boolean;
}

@Component({
  selector: 'app-assento-mapa',
  standalone: true,
  templateUrl: './assento-mapa.component.html',
  styleUrl: './assento-mapa.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentoMapaComponent {
  readonly assentos = input.required<AssentoMapaView[]>();
  readonly selecionados = input<ReadonlySet<string>>(new Set());
  readonly seatClick = output<CliqueAssentoMapa>();

  readonly filas = computed(() => {
    const filas = new Map<string, { x: number; y: number }>();
    for (const assento of this.assentos()) {
      const atual = filas.get(assento.layout.fila);
      const x = assento.layout.x ?? 0;
      const y = assento.layout.y ?? 0;
      filas.set(assento.layout.fila, {
        x: atual ? Math.min(atual.x, x) - 40 : x - 40,
        y: atual ? Math.min(atual.y, y) : y,
      });
    }
    return Array.from(filas.entries())
      .sort((a, b) => a[1].y - b[1].y)
      .map(([fila, posicao]) => ({ fila, ...posicao }));
  });

  estaSelecionado(assento: AssentoMapaView): boolean {
    return assento.assentoId !== null && this.selecionados().has(assento.assentoId);
  }

  clicar(assento: AssentoMapaView, event: Event): void {
    const shift = event instanceof MouseEvent ? event.shiftKey : false;
    this.seatClick.emit({ assento, shift });
  }

  preenchimento(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#3b5bdb';
    }
    switch (assento.situacao) {
      case 'OCUPADO':
        return '#e6e9ef';
      case 'BLOQUEADO_MANUTENCAO':
        return '#fef3c7';
      case 'BLOQUEADO_RESERVA':
        return '#dbeafe';
      default:
        return '#ffffff';
    }
  }

  borda(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#2f4ac0';
    }
    switch (assento.situacao) {
      case 'OCUPADO':
        return '#e6e9ef';
      case 'BLOQUEADO_MANUTENCAO':
        return '#d97706';
      case 'BLOQUEADO_RESERVA':
        return '#2563eb';
      default:
        return '#7b8697';
    }
  }

  texto(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#ffffff';
    }
    return assento.situacao === 'OCUPADO' ? '#737373' : '#525252';
  }

  largura(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? 55 : 26;
  }

  rotuloSituacao(situacao: SituacaoNoEvento): string {
    switch (situacao) {
      case 'OCUPADO':
        return 'Ocupado';
      case 'BLOQUEADO_MANUTENCAO':
        return 'Bloqueado · manutenção';
      case 'BLOQUEADO_RESERVA':
        return 'Bloqueado · reserva';
      case 'DISPONIVEL':
        return 'Disponível';
    }
  }
}
