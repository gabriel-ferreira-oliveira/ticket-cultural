import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { SituacaoNoEvento, TipoAssento } from '@repo/utils';
import type { AssentoMapaView, CliqueAssentoMapa } from './assento-mapa.component';
import {
  PLANTA_V4,
  gerarPlanta,
  type AssentoPlantaPosicionado,
} from './assento-planta.component.geometry';

@Component({
  selector: 'app-assento-planta',
  standalone: true,
  templateUrl: './assento-planta.component.html',
  styleUrl: './assento-planta.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentoPlantaComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly assentos = input.required<AssentoMapaView[]>();
  readonly selecionados = input<ReadonlySet<string>>(new Set());
  readonly filtroIdentificacao = input('');
  readonly filtroTipo = input<TipoAssento | ''>('');
  readonly filtroSituacao = input<SituacaoNoEvento | ''>('');
  readonly seatClick = output<CliqueAssentoMapa>();
  readonly rowSelect = output<string>();

  readonly focoAtual = signal<string | null>(null);
  readonly assentoDestacado = signal<AssentoPlantaPosicionado | null>(null);

  readonly planta = computed(() => gerarPlanta(this.assentos()));
  readonly viewBox = `0 0 ${PLANTA_V4.largura} ${PLANTA_V4.altura}`;

  readonly assentosOrdenados = computed(() =>
    [...this.planta().assentos].sort((a, b) => {
      const coluna = a.coluna.localeCompare(b.coluna);
      if (coluna !== 0) {
        return coluna;
      }
      const bloco = this.ordemBloco(a.bloco) - this.ordemBloco(b.bloco);
      if (bloco !== 0) {
        return bloco;
      }
      return a.assento.layout.numero - b.assento.layout.numero;
    }),
  );

  readonly posicaoFerramenta = computed(() => {
    const assento = this.assentoDestacado();
    if (!assento) {
      return null;
    }
    return {
      left: Math.min(88, Math.max(12, (assento.x / PLANTA_V4.largura) * 100)),
      top: Math.min(96, Math.max(4, (assento.y / PLANTA_V4.altura) * 100)),
    };
  });

  chave(assento: AssentoMapaView): string {
    return `${assento.layout.fila}:${assento.layout.numero}`;
  }

  estaSelecionado(assento: AssentoMapaView): boolean {
    return assento.assentoId !== null && this.selecionados().has(assento.assentoId);
  }

  estaAtenuado(assento: AssentoMapaView): boolean {
    const termo = this.filtroIdentificacao().trim().toUpperCase();
    const tipo = this.filtroTipo();
    const situacao = this.filtroSituacao();

    if (!termo && !tipo && !situacao) {
      return false;
    }
    const identificacao = `${assento.layout.fila}${assento.layout.numero}`.toUpperCase();
    if (termo && !identificacao.includes(termo)) {
      return true;
    }
    if (tipo && assento.layout.tipo !== tipo) {
      return true;
    }
    if (situacao && assento.situacao !== situacao) {
      return true;
    }
    return false;
  }

  clicar(assento: AssentoMapaView, event: Event): void {
    const shift = event instanceof MouseEvent ? event.shiftKey : false;
    this.seatClick.emit({ assento, shift });
  }

  selecionarFila(fila: string): void {
    this.rowSelect.emit(fila);
  }

  destacar(assento: AssentoPlantaPosicionado): void {
    this.assentoDestacado.set(assento);
  }

  limparDestaque(): void {
    this.assentoDestacado.set(null);
  }

  tabindex(assento: AssentoMapaView): number {
    const foco = this.focoAtual();
    if (foco) {
      return foco === this.chave(assento) ? 0 : -1;
    }
    const primeiro = this.assentosOrdenados()[0]?.assento;
    return primeiro && this.chave(primeiro) === this.chave(assento) ? 0 : -1;
  }

  aoFocar(assento: AssentoPlantaPosicionado): void {
    this.focoAtual.set(this.chave(assento.assento));
    this.destacar(assento);
  }

  aoSairDoFoco(): void {
    this.limparDestaque();
  }

  aoTeclar(event: KeyboardEvent, assento: AssentoPlantaPosicionado): void {
    const ordenados = this.assentosOrdenados();
    const indice = ordenados.findIndex(
      (item) => this.chave(item.assento) === this.chave(assento.assento),
    );

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.clicar(assento.assento, event);
        return;
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        this.focarIndice(ordenados, indice + 1);
        return;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        this.focarIndice(ordenados, indice - 1);
        return;
      case 'Home':
        event.preventDefault();
        this.focarIndice(ordenados, 0);
        return;
      case 'End':
        event.preventDefault();
        this.focarIndice(ordenados, ordenados.length - 1);
        return;
      default:
        return;
    }
  }

  larguraAssento(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? 24 : 14;
  }

  almofadaX(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? -14 : -9;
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

  rotuloLongo(assento: AssentoMapaView): string {
    if (assento.layout.tipo === 'CADEIRANTE') {
      return `Fileira ${assento.layout.fila} · espaço para cadeirante`;
    }
    if (assento.layout.tipo === 'DUPLO') {
      return `Fileira ${assento.layout.fila} · assento duplo ${assento.layout.numero}`;
    }
    return `Fileira ${assento.layout.fila} · assento ${assento.layout.numero}`;
  }

  private ordemBloco(bloco: string): number {
    return PLANTA_V4.ordemBlocos.indexOf(
      bloco as (typeof PLANTA_V4.ordemBlocos)[number],
    );
  }

  private focarIndice(assentos: AssentoPlantaPosicionado[], indice: number): void {
    if (assentos.length === 0) {
      return;
    }
    const normalizado = Math.min(assentos.length - 1, Math.max(0, indice));
    const proximo = assentos[normalizado].assento;
    const chave = this.chave(proximo);
    this.focoAtual.set(chave);
    const elemento = (this.host.nativeElement as HTMLElement).querySelector<SVGGElement>(
      `[data-assento="${chave}"]`,
    );
    elemento?.focus();
  }
}
