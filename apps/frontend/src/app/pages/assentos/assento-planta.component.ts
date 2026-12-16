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
import type {
  AssentoMapaView,
  CliqueAssentoMapa,
  ContextoAssentoMapa,
} from './assento-mapa.component';
import {
  PLANTA_V4,
  gerarPlanta,
  type AssentoPlantaPosicionado,
  type RotuloFileiraPlanta,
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
  readonly rotacaoMapa = input(0);
  readonly permitirMenuContexto = input(false);
  readonly seatClick = output<CliqueAssentoMapa>();
  readonly seatContextMenu = output<ContextoAssentoMapa>();
  readonly rowSelect = output<string>();

  readonly plantaConfig = PLANTA_V4;

  readonly focoAtual = signal<string | null>(null);
  readonly assentoDestacado = signal<AssentoPlantaPosicionado | null>(null);

  readonly planta = computed(() => gerarPlanta(this.assentos()));
  private readonly rotacaoNormalizada = computed(
    () => ((this.rotacaoMapa() % 360) + 360) % 360,
  );

  readonly viewBox = computed(() =>
    this.rotacaoNormalizada() % 180 === 0
      ? `0 0 ${PLANTA_V4.largura} ${PLANTA_V4.altura}`
      : `0 0 ${PLANTA_V4.altura} ${PLANTA_V4.largura}`,
  );

  readonly transformacaoMapa = computed(() => {
    switch (this.rotacaoNormalizada()) {
      case 90:
        return `translate(${PLANTA_V4.altura} 0) rotate(90)`;
      case 180:
        return `translate(${PLANTA_V4.largura} ${PLANTA_V4.altura}) rotate(180)`;
      case 270:
        return `translate(0 ${PLANTA_V4.largura}) rotate(-90)`;
      default:
        return '';
    }
  });

  readonly giroRotulo = computed(() => -this.rotacaoNormalizada());

  readonly rotacaoPalco = computed(() => {
    const rotacao = this.rotacaoNormalizada();
    const alvo = rotacao % 180 === 0 ? -90 : 0;
    return alvo - rotacao;
  });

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
    const tela = this.coordenadaTela(assento);
    return {
      left: Math.min(88, Math.max(12, (tela.x / tela.largura) * 100)),
      top: Math.min(96, Math.max(4, (tela.y / tela.altura) * 100)),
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

  aoAbrirContexto(assento: AssentoMapaView, event: MouseEvent): void {
    if (!this.permitirMenuContexto()) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.seatContextMenu.emit({
      assento,
      clientX: event.clientX,
      clientY: event.clientY,
    });
  }

  transformacao(item: AssentoPlantaPosicionado): string {
    return `translate(${item.x.toFixed(1)} ${item.y.toFixed(1)}) rotate(${item.angulo.toFixed(1)})`;
  }

  rotacaoConteudo(item: AssentoPlantaPosicionado): string {
    return (-(this.rotacaoNormalizada() + item.angulo)).toFixed(1);
  }

  posicoesRotulo(rotulo: RotuloFileiraPlanta): Array<{ x: number; y: number }> {
    return [
      { x: rotulo.xSuperior, y: rotulo.ySuperior },
      { x: rotulo.xCentral, y: rotulo.yCentral },
      { x: rotulo.xInferior, y: rotulo.yInferior },
    ];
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

  larguraAssento(_assento: AssentoMapaView): number {
    return 14;
  }

  almofadaX(_assento: AssentoMapaView): number {
    return -9;
  }

  alturaAssento(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? 35 : 15;
  }

  encostoY(assento: AssentoMapaView): number {
    return assento.layout.tipo === 'DUPLO' ? -17.5 : -7.5;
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

  private coordenadaTela(item: AssentoPlantaPosicionado): {
    x: number;
    y: number;
    largura: number;
    altura: number;
  } {
    const largura = PLANTA_V4.largura;
    const altura = PLANTA_V4.altura;

    switch (this.rotacaoNormalizada()) {
      case 90:
        return { x: altura - item.y, y: item.x, largura: altura, altura: largura };
      case 180:
        return { x: largura - item.x, y: altura - item.y, largura, altura };
      case 270:
        return { x: item.y, y: largura - item.x, largura: altura, altura: largura };
      default:
        return { x: item.x, y: item.y, largura, altura };
    }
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
