import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  type AssentoDto,
  type EspectadorResumoDto,
  type EventoResumoDto,
  type IngressoDto,
  type LayoutAssentoDto,
  type MapaAssentoDto,
  type TrocarAssentoDto,
} from '@repo/utils';
import {
  sugerirGrupo,
  type AssentoSugestao,
} from '../../core/ingressos/sugestao-ingressos';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from '../assentos/assentos.service';
import type { AssentoMapaView } from '../assentos/assento-mapa.component';
import { MapaSelecaoAssentosComponent } from '../assentos/mapa-selecao-assentos.component';
import { gerarPlanta } from '../assentos/assento-planta.component.geometry';
import { DestaqueTvService } from './destaque-tv.service';
import { EspectadoresIngressoService } from './espectadores-ingresso.service';
import { EventosDisponiveisService } from './eventos-disponiveis.service';
import { IngressosService } from './ingressos.service';

@Component({
  selector: 'app-troca-assento-page',
  standalone: true,
  imports: [MapaSelecaoAssentosComponent, ButtonComponent, DatePipe],
  templateUrl: './troca-assento-page.component.html',
  styleUrl: './troca-assento-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrocaAssentoPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ingressosService = inject(IngressosService);
  private readonly eventosService = inject(EventosDisponiveisService);
  private readonly espectadoresService = inject(EspectadoresIngressoService);
  private readonly assentosService = inject(AssentosService);
  private readonly destaque = inject(DestaqueTvService);
  private readonly toast = inject(ToastService);

  readonly ingresso = signal<IngressoDto | null>(null);
  readonly espectador = signal<EspectadorResumoDto | null>(null);
  readonly evento = signal<EventoResumoDto | null>(null);
  readonly layout = signal<LayoutAssentoDto[]>([]);
  readonly catalogo = signal<AssentoDto[]>([]);
  readonly mapa = signal<MapaAssentoDto[] | null>(null);
  readonly selecionados = signal<ReadonlySet<string>>(new Set());
  readonly selecaoValida = signal(true);
  readonly sugestaoMensagem = signal<string | null>(null);
  readonly carregando = signal(true);
  readonly confirmando = signal(false);
  readonly erro = signal<string | null>(null);

  private sugestaoAplicadaPara: readonly AssentoSugestao[] | null = null;
  private sugestaoAplicadaN = 0;

  readonly n = computed(() => this.ingresso()?.assentos.length ?? 1);

  readonly catalogoPorChave = computed(
    () =>
      new Map(
        this.catalogo().map((assento) => [
          `${assento.fila}:${assento.numero}`,
          assento,
        ]),
      ),
  );

  readonly mapaPorChave = computed(
    () =>
      new Map(
        (this.mapa() ?? []).map((assento) => [
          `${assento.fila}:${assento.numero}`,
          assento,
        ]),
      ),
  );

  readonly assentosView = computed<AssentoMapaView[]>(() => {
    const catalogo = this.catalogoPorChave();
    const mapa = this.mapaPorChave();

    return this.layout()
      .filter((assento) => assento.exibirNoMapa)
      .map((assento) => {
        const chave = `${assento.fila}:${assento.numero}`;
        const catalogoItem = catalogo.get(chave);
        const mapaItem = mapa.get(chave);
        return {
          layout: assento,
          assentoId: catalogoItem?.id ?? null,
          situacao: mapaItem?.situacao ?? 'DISPONIVEL',
          bloqueioId: mapaItem?.bloqueioId ?? null,
        };
      });
  });

  readonly assentosSugestao = computed<AssentoSugestao[]>(() =>
    gerarPlanta(this.assentosView())
      .assentos.filter((item) => item.assento.assentoId !== null)
      .map((item) => ({
        id: item.assento.assentoId as string,
        fileira: item.assento.layout.fila,
        numero: item.assento.layout.numero,
        bloco: item.bloco,
        tipo: item.assento.layout.tipo,
        preferencial: item.assento.layout.preferencial,
        situacao: item.assento.situacao,
        y: item.y,
      })),
  );

  readonly resumoAssentos = computed(() => {
    const dependentes = this.ingresso()?.dependentes ?? [];
    const porId = new Map(
      this.assentosView()
        .filter((assento) => assento.assentoId !== null)
        .map((assento) => [assento.assentoId as string, assento]),
    );

    return [...this.selecionados()].map((id, indice) => {
      const view = porId.get(id);
      return {
        identificacao: view
          ? `${view.layout.fila}${view.layout.numero}`
          : id,
        nome:
          indice === 0
            ? this.ingresso()?.titularNome ?? 'Titular'
            : dependentes[indice - 1]?.dependenteNome ?? 'Dependente',
      };
    });
  });

  readonly podeConfirmar = computed(
    () =>
      this.ingresso() !== null &&
      this.selecionados().size === this.n() &&
      this.selecaoValida() &&
      !this.confirmando(),
  );

  constructor() {
    effect(() => {
      const n = this.n();
      const assentos = this.assentosSugestao();
      if (assentos.length === 0) return;
      if (
        this.sugestaoAplicadaPara === assentos &&
        this.sugestaoAplicadaN === n
      ) {
        return;
      }

      this.sugestaoAplicadaPara = assentos;
      this.sugestaoAplicadaN = n;
      this.sugerir(n, assentos);
    });

    effect(() => {
      const evento = this.evento();
      const selecionados = this.selecionados();
      if (!evento) return;
      if (selecionados.size === 0) {
        this.destaque.limpar();
        return;
      }
      const ids = this.assentosView()
        .filter(
          (assento) =>
            assento.assentoId !== null &&
            selecionados.has(assento.assentoId),
        )
        .map((assento) => `${assento.layout.fila}${assento.layout.numero}`);
      if (ids.length > 0) {
        this.destaque.atualizar(evento.id, ids);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.erro.set('Ingresso não informado');
      this.carregando.set(false);
      return;
    }

    try {
      const ingresso = await firstValueFrom(
        this.ingressosService.findOne(id),
      );
      this.ingresso.set(ingresso);
      const [evento, espectador] = await Promise.all([
        firstValueFrom(this.eventosService.buscar(ingresso.eventoId)),
        firstValueFrom(
          this.espectadoresService.buscarPorId(ingresso.espectadorId),
        ),
      ]);
      this.evento.set(evento);
      this.espectador.set(espectador);
      await this.carregarMapa(evento.id);
    } catch (erro) {
      this.erro.set(this.mensagemErro(erro));
    } finally {
      this.carregando.set(false);
    }
  }

  ngOnDestroy(): void {
    this.destaque.limpar();
  }

  private async carregarMapa(eventoId: string): Promise<void> {
    const [layout, catalogo, mapa] = await Promise.all([
      firstValueFrom(this.assentosService.consultarLayout()),
      firstValueFrom(this.assentosService.listarTodos()),
      firstValueFrom(this.assentosService.consultarMapa(eventoId)),
    ]);
    this.layout.set(layout);
    this.catalogo.set(catalogo);
    this.mapa.set(mapa.assentos);
  }

  sugerirNovamente(): void {
    const assentos = this.assentosSugestao();
    if (assentos.length === 0) {
      return;
    }

    this.sugerir(this.n(), assentos);
  }

  onSelecaoChange(selecao: ReadonlySet<string>): void {
    this.selecionados.set(selecao);
    if (selecao.size === 0 || this.n() === 1) {
      this.selecaoValida.set(true);
      this.erro.set(null);
      return;
    }

    this.validarSelecaoManual();
  }

  onLimiteAtingido(): void {
    this.erro.set(
      `A troca permite no máximo ${this.n()} assento(s). Remova um para trocar.`,
    );
  }

  onAssentoIndisponivel(): void {
    this.erro.set('Este assento não está disponível para seleção.');
  }

  private validarSelecaoManual(): void {
    const n = this.n();
    if (n === 1) {
      this.selecaoValida.set(true);
      this.erro.set(null);
      return;
    }

    const selecionados = this.assentosSugestao().filter((assento) =>
      this.selecionados().has(assento.id),
    );
    if (selecionados.length !== n) {
      this.selecaoValida.set(false);
      this.erro.set(null);
      return;
    }

    const linhas = new Set(
      selecionados.map((assento) => `${assento.fileira}|${assento.bloco}`),
    );
    const simples = selecionados.every(
      (assento) =>
        assento.tipo === 'SIMPLES' &&
        !assento.preferencial &&
        assento.situacao === 'DISPONIVEL',
    );
    const numeros = selecionados
      .map((assento) => assento.numero)
      .sort((a, b) => a - b);
    const consecutivos = numeros.every(
      (numero, indice) =>
        indice === 0 || numero === numeros[indice - 1] + 1,
    );
    const ok = linhas.size === 1 && simples && consecutivos;

    this.selecaoValida.set(ok);
    this.erro.set(
      ok
        ? null
        : 'Selecione assentos livres, simples, não preferenciais, consecutivos e na mesma fileira/bloco.',
    );
    if (ok) {
      this.sugestaoMensagem.set(
        `Seleção: fileira ${selecionados[0].fileira}, assentos ${numeros[0]} a ${numeros[numeros.length - 1]}`,
      );
    }
  }

  private sugerir(n: number, assentos: readonly AssentoSugestao[]): void {
    const grupo = sugerirGrupo(assentos, n);
    if (!grupo) {
      if (this.selecionados().size > 0) {
        this.selecionados.set(new Set());
      }
      this.selecaoValida.set(false);
      this.sugestaoMensagem.set(
        `Não há ${n} lugares livres juntos nesta sessão`,
      );
      return;
    }

    const selecao = new Set(grupo.map((assento) => assento.id));
    const atual = this.selecionados();
    const mesmaSelecao =
      atual.size === selecao.size &&
      [...selecao].every((id) => atual.has(id));
    if (!mesmaSelecao) {
      this.selecionados.set(selecao);
    }
    this.selecaoValida.set(true);
    const primeiro = grupo[0];
    const ultimo = grupo[grupo.length - 1];
    this.sugestaoMensagem.set(
      `Sugestão: fileira ${primeiro.fileira}, assentos ${primeiro.numero} a ${ultimo.numero}`,
    );
  }

  confirmar(): void {
    const ingresso = this.ingresso();
    const evento = this.evento();
    if (!ingresso || !evento || !this.podeConfirmar()) {
      return;
    }

    const dependentes = ingresso.dependentes;
    const assentoIds = [...this.selecionados()];
    const assentos = assentoIds.map((assentoId, indice) => ({
      assentoId,
      dependenteId:
        indice === 0
          ? null
          : dependentes[indice - 1]?.dependenteId ?? null,
    }));
    const dto: TrocarAssentoDto = {
      assentos,
      version: ingresso.version,
    };

    this.confirmando.set(true);
    this.erro.set(null);
    this.ingressosService.trocar(ingresso.id, dto).subscribe({
      next: (novo) => {
        this.confirmando.set(false);
        this.destaque.limpar();
        this.toast.success('Troca de assento realizada com sucesso!');
        void this.router.navigate(
          ['/ingressos', novo.id, 'comprovante'],
          { queryParams: { imprimir: 1 } },
        );
      },
      error: (erro: unknown) => {
        this.confirmando.set(false);
        this.erro.set(this.mensagemErro(erro));
        if (erro instanceof HttpErrorResponse && erro.status === 409) {
          this.selecionados.set(new Set());
          this.selecaoValida.set(false);
          void this.carregarMapa(evento.id);
        }
      },
    });
  }

  voltar(): void {
    void this.router.navigate(['/ingressos']);
  }

  private mensagemErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      const body = erro.error as { message?: string } | null;
      return body?.message ?? 'Não foi possível concluir a troca';
    }
    if (erro instanceof Error) {
      return erro.message;
    }
    return 'Não foi possível concluir a troca';
  }
}
