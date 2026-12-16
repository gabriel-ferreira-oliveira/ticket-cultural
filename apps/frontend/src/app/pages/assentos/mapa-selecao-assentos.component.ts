import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import type { SituacaoNoEvento, TipoAssento } from '@repo/utils';
import type {
  AssentoMapaView,
  CliqueAssentoMapa,
  ContextoAssentoMapa,
} from './assento-mapa.component';
import { AssentoMapaComponent } from './assento-mapa.component';
import { AssentoPlantaComponent } from './assento-planta.component';
import {
  alternarSelecao,
  selecionarFileira,
  selecionarIntervalo,
} from './selecao-assentos';

@Component({
  selector: 'app-mapa-selecao-assentos',
  standalone: true,
  imports: [AssentoPlantaComponent, AssentoMapaComponent],
  templateUrl: './mapa-selecao-assentos.component.html',
  styleUrl: './mapa-selecao-assentos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapaSelecaoAssentosComponent {
  readonly assentos = input.required<AssentoMapaView[]>();
  readonly selecionados = model<ReadonlySet<string>>(new Set());
  readonly zoom = model(1);
  readonly rotacao = model(0);
  readonly limiteSelecao = input<number | null>(null);
  readonly permitirSelecao = input(true);
  readonly permitirIntervalo = input(true);
  readonly permitirSelecaoFileira = input(true);
  readonly filtroIdentificacao = input('');
  readonly filtroTipo = input<TipoAssento | ''>('');
  readonly filtroSituacao = input<SituacaoNoEvento | ''>('');
  readonly usarPlantaV4 = input(true);
  readonly mostrarControles = input(false);
  readonly mostrarLegenda = input(false);
  readonly mostrarDicas = input(false);
  readonly atalhosAtivos = input(true);
  readonly permitirMenuContexto = input(false);

  readonly selecaoChange = output<ReadonlySet<string>>();
  readonly assentoAcao = output<CliqueAssentoMapa>();
  readonly assentoContextMenu = output<ContextoAssentoMapa>();
  readonly limiteAtingido = output<void>();

  readonly ultimoSelecionado = signal<string | null>(null);
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly totalLivres = computed(
    () =>
      this.assentos().filter((assento) => assento.situacao === 'DISPONIVEL')
        .length,
  );
  readonly totalSelecionados = computed(() => this.selecionados().size);
  readonly totalOcupados = computed(
    () =>
      this.assentos().filter((assento) => assento.situacao === 'OCUPADO')
        .length,
  );
  readonly totalBloqueados = computed(
    () =>
      this.assentos().filter(
        (assento) =>
          assento.situacao === 'BLOQUEADO_MANUTENCAO' ||
          assento.situacao === 'BLOQUEADO_RESERVA',
      ).length,
  );

  aoClicarAssento(event: CliqueAssentoMapa): void {
    const assento = event.assento;
    if (assento.situacao !== 'DISPONIVEL' || !assento.assentoId) {
      this.assentoAcao.emit(event);
      return;
    }

    if (!this.permitirSelecao()) {
      return;
    }

    const selecaoAtual = this.selecionados();
    const limite = this.limiteSelecao();
    const substituir =
      limite !== null && selecaoAtual.size >= limite
        ? this.assentoParaSubstituir(selecaoAtual)
        : null;

    const resultado =
      event.shift && this.permitirIntervalo()
        ? selecionarIntervalo(
            this.assentos(),
            selecaoAtual,
            this.ultimoSelecionado(),
            assento.assentoId,
            limite,
          )
        : alternarSelecao(
            selecaoAtual,
            assento.assentoId,
            limite,
            substituir,
          );

    this.aplicarSelecao(resultado, assento.assentoId);
  }

  aoSelecionarFileira(fila: string): void {
    if (!this.permitirSelecao() || !this.permitirSelecaoFileira()) {
      return;
    }

    const resultado = selecionarFileira(
      this.assentos(),
      this.selecionados(),
      fila,
      this.limiteSelecao(),
    );
    if (!resultado) {
      this.limiteAtingido.emit();
      return;
    }

    this.ultimoSelecionado.set(null);
    this.selecionados.set(resultado);
    this.selecaoChange.emit(resultado);
  }

  girar(): void {
    this.rotacao.set((this.rotacao() + 90) % 360);
  }

  diminuirZoom(): void {
    this.zoom.set(Math.max(0.6, Math.round((this.zoom() - 0.1) * 10) / 10));
  }

  aumentarZoom(): void {
    this.zoom.set(Math.min(1.4, Math.round((this.zoom() + 0.1) * 10) / 10));
  }

  ajustarZoom(): void {
    this.zoom.set(1);
  }

  @HostListener('document:keydown', ['$event'])
  onAtalhoRotacao(event: KeyboardEvent): void {
    if (
      !this.atalhosAtivos() ||
      event.defaultPrevented ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.key.toLowerCase() !== 'r' ||
      this.digitando(event) ||
      this.modalAberto()
    ) {
      return;
    }

    event.preventDefault();
    this.girar();
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!this.atalhosAtivos() || event.defaultPrevented || this.modalAberto()) {
      return;
    }

    this.selecionados.set(new Set());
    this.ultimoSelecionado.set(null);
    this.selecaoChange.emit(new Set());
  }

  private aplicarSelecao(
    resultado: ReadonlySet<string> | null,
    assentoId: string,
  ): void {
    if (!resultado) {
      this.limiteAtingido.emit();
      return;
    }

    this.ultimoSelecionado.set(assentoId);
    this.selecionados.set(resultado);
    this.selecaoChange.emit(resultado);
  }

  private assentoParaSubstituir(
    selecao: ReadonlySet<string>,
  ): string | null {
    // FIFO: remove o assento mais antigo da seleção ao atingir o limite máximo.
    return selecao.values().next().value ?? null;
  }

  private digitando(event: KeyboardEvent): boolean {
    const alvo = event.target as HTMLElement | null;
    return (
      alvo?.tagName === 'INPUT' ||
      alvo?.tagName === 'TEXTAREA' ||
      alvo?.tagName === 'SELECT' ||
      alvo?.isContentEditable === true
    );
  }

  private modalAberto(): boolean {
    return document.querySelector('[role="dialog"]') !== null;
  }
}
