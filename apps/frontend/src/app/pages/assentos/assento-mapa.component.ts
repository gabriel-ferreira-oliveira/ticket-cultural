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
import type { LayoutAssentoDto, SituacaoNoEvento } from '@repo/utils';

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

export interface ContextoAssentoMapa {
  assento: AssentoMapaView;
  clientX: number;
  clientY: number;
}

interface GrupoFileira {
  chave: string;
  fila: string;
  setor: string;
  x: number;
  y: number;
}

interface PosicaoFerramenta {
  left: number;
  top: number;
}

const VIEW_X = 0;
const VIEW_Y = 110;
const VIEW_WIDTH = 1444;
const VIEW_HEIGHT = 620;

@Component({
  selector: 'app-assento-mapa',
  standalone: true,
  templateUrl: './assento-mapa.component.html',
  styleUrl: './assento-mapa.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentoMapaComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly assentos = input.required<AssentoMapaView[]>();
  readonly selecionados = input<ReadonlySet<string>>(new Set());
  readonly seatClick = output<CliqueAssentoMapa>();
  readonly rowSelect = output<string>();

  readonly focoAtual = signal<string | null>(null);
  readonly assentoDestacado = signal<AssentoMapaView | null>(null);

  readonly viewBox = `${VIEW_X} ${VIEW_Y} ${VIEW_WIDTH} ${VIEW_HEIGHT}`;

  readonly assentosOrdenados = computed(() =>
    [...this.assentos()]
      .filter((assento) => assento.layout.x !== null && assento.layout.y !== null)
      .sort((a, b) => {
        const setor = this.ordemSetor(a.layout.setor) - this.ordemSetor(b.layout.setor);
        if (setor !== 0) {
          return setor;
        }
        const fila = a.layout.fila.localeCompare(b.layout.fila);
        if (fila !== 0) {
          return fila;
        }
        return a.layout.numero - b.layout.numero;
      }),
  );

  readonly filas = computed<GrupoFileira[]>(() => {
    const grupos = new Map<string, { fila: string; setor: string; assento: AssentoMapaView }>();

    for (const assento of this.assentosOrdenados()) {
      const chave = `${assento.layout.setor}:${assento.layout.fila}`;
      if (!grupos.has(chave)) {
        grupos.set(chave, {
          fila: assento.layout.fila,
          setor: assento.layout.setor,
          assento,
        });
      }
    }

    return Array.from(grupos.entries())
      .map(([chave, grupo]) => ({
        chave,
        fila: grupo.fila,
        setor: grupo.setor,
        x: (grupo.assento.layout.x ?? 0) - 44,
        y: grupo.assento.layout.y ?? 0,
      }))
      .sort((a, b) => {
        const setor = this.ordemSetor(a.setor) - this.ordemSetor(b.setor);
        if (setor !== 0) {
          return setor;
        }
        return a.fila.localeCompare(b.fila);
      });
  });

  readonly posicaoFerramenta = computed<PosicaoFerramenta | null>(() => {
    const assento = this.assentoDestacado();
    if (!assento) {
      return null;
    }
    const x = assento.layout.x ?? 0;
    const y = assento.layout.y ?? 0;
    const left = ((x - VIEW_X) / VIEW_WIDTH) * 100;
    const top = ((y - VIEW_Y) / VIEW_HEIGHT) * 100;
    return {
      left: Math.min(86, Math.max(14, left)),
      top: Math.max(6, top),
    };
  });

  chave(assento: AssentoMapaView): string {
    return `${assento.layout.fila}:${assento.layout.numero}`;
  }

  estaSelecionado(assento: AssentoMapaView): boolean {
    return assento.assentoId !== null && this.selecionados().has(assento.assentoId);
  }

  clicar(assento: AssentoMapaView, event: Event): void {
    const shift = event instanceof MouseEvent ? event.shiftKey : false;
    this.seatClick.emit({ assento, shift });
  }

  selecionarFila(fila: string): void {
    this.rowSelect.emit(fila);
  }

  destacar(assento: AssentoMapaView): void {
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
    const primeiro = this.assentosOrdenados()[0];
    return primeiro && this.chave(primeiro) === this.chave(assento) ? 0 : -1;
  }

  aoFocar(assento: AssentoMapaView): void {
    this.focoAtual.set(this.chave(assento));
    this.destacar(assento);
  }

  aoSairDoFoco(): void {
    this.limparDestaque();
  }

  aoTeclar(event: KeyboardEvent, assento: AssentoMapaView): void {
    const ordenados = this.assentosOrdenados();
    const indice = ordenados.findIndex((item) => this.chave(item) === this.chave(assento));

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.clicar(assento, event);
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

  preenchimento(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#f3e6d2';
    }
    switch (assento.situacao) {
      case 'OCUPADO':
        return '#e6ecf7';
      case 'BLOQUEADO_MANUTENCAO':
        return 'url(#padrao-manutencao)';
      case 'BLOQUEADO_RESERVA':
        return 'url(#padrao-reserva)';
      default:
        return assento.layout.preferencial ? '#eaf1ff' : '#ffffff';
    }
  }

  borda(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#b07a3a';
    }
    switch (assento.situacao) {
      case 'OCUPADO':
        return 'transparent';
      case 'BLOQUEADO_MANUTENCAO':
        return '#a33a32';
      case 'BLOQUEADO_RESERVA':
        return '#a33a32';
      default:
        if (assento.layout.tipo === 'CADEIRANTE') {
          return '#1c55c9';
        }
        return assento.layout.preferencial ? '#1c55c9' : '#7a8fae';
    }
  }

  larguraBorda(assento: AssentoMapaView): number {
    if (this.estaSelecionado(assento)) {
      return 1.5;
    }
    if (assento.situacao === 'OCUPADO') {
      return 0;
    }
    return assento.layout.tipo === 'CADEIRANTE' ||
      assento.layout.preferencial ||
      assento.situacao.startsWith('BLOQUEADO')
      ? 1.3
      : 1;
  }

  texto(assento: AssentoMapaView): string {
    if (this.estaSelecionado(assento)) {
      return '#8a5a12';
    }
    switch (assento.situacao) {
      case 'BLOQUEADO_MANUTENCAO':
        return '#8f2f28';
      case 'BLOQUEADO_RESERVA':
        return '#8f2f28';
      default:
        return '#3d5173';
    }
  }

  corIcone(assento: AssentoMapaView): string {
    return this.estaSelecionado(assento) ? '#8a5a12' : '#0f3a91';
  }

  corEstrela(assento: AssentoMapaView): string {
    return this.estaSelecionado(assento) ? '#8a5a12' : '#1c55c9';
  }

  largura(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? 54.8 : 26;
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

  private ordemSetor(setor: string): number {
    switch (setor) {
      case 'ESQUERDO':
        return 0;
      case 'CENTRAL':
        return 1;
      case 'DIREITO':
        return 2;
      default:
        return 3;
    }
  }

  private focarIndice(assentos: AssentoMapaView[], indice: number): void {
    if (assentos.length === 0) {
      return;
    }
    const indiceNormalizado = Math.min(assentos.length - 1, Math.max(0, indice));
    const proximo = assentos[indiceNormalizado];
    const chave = this.chave(proximo);
    this.focoAtual.set(chave);
    const elemento = (this.host.nativeElement as HTMLElement).querySelector<SVGGElement>(
      `[data-assento="${chave}"]`,
    );
    elemento?.focus();
  }
}
