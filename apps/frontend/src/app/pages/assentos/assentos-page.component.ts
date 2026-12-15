import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ASSENTO_ROLES, SITUACOES_NO_EVENTO, TIPOS_ASSENTO } from '@repo/utils';
import type {
  AssentoDto,
  BloqueioDto,
  LayoutAssentoDto,
  MapaAssentoDto,
  SituacaoNoEvento,
  TipoAssento,
} from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { EventosService, formatarEtiquetaEvento } from './eventos.service';
import type { EventoResumo } from './eventos.service';
import { AssentoFormModalComponent } from './assento-form-modal.component';
import type { AssentoMapaView } from './assento-mapa.component';
import { MapaSelecaoAssentosComponent } from './mapa-selecao-assentos.component';
import { AssentosResumoComponent } from './assentos-resumo.component';
import type { AssentoFormModalData, AssentoFormModalResult } from './assento-form-modal.component';
import { SequenciaFormModalComponent } from './sequencia-form-modal.component';
import { BloqueioFormModalComponent } from './bloqueio-form-modal.component';
import type { BloqueioFormModalData } from './bloqueio-form-modal.component';
import { DesbloqueioModalComponent } from './desbloqueio-modal.component';
import type { DesbloqueioModalData } from './desbloqueio-modal.component';

type Visualizacao = 'lista' | 'mapa';

@Component({
  selector: 'app-assentos-page',
  standalone: true,
  imports: [
    ButtonComponent,
    BadgeComponent,
    DatePipe,
    RouterLink,
    MapaSelecaoAssentosComponent,
    AssentosResumoComponent,
  ],
  templateUrl: './assentos-page.component.html',
  styleUrl: './assentos-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentosPageComponent implements OnInit {
  private readonly assentosService = inject(AssentosService);
  private readonly eventosService = inject(EventosService);
  private readonly authService = inject(AuthService);
  private readonly dialogService = inject(UiDialogService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  readonly tipos = TIPOS_ASSENTO;
  readonly situacoes = SITUACOES_NO_EVENTO;
  readonly roles = ASSENTO_ROLES;

  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly catalogo = signal<AssentoDto[]>([]);
  readonly layout = signal<LayoutAssentoDto[]>([]);
  readonly eventos = signal<EventoResumo[]>([]);
  readonly eventoDetalhe = signal<EventoResumo | null>(null);
  readonly modo = signal<'evento' | 'estrutura'>(
    this.route?.snapshot.paramMap.get('eventoId') ? 'evento' : 'estrutura',
  );
  readonly voltarOrigem = signal<string | null>(
    this.route?.snapshot.queryParamMap.get('voltar') ?? null,
  );
  readonly eventoId = signal(
    this.route?.snapshot.paramMap.get('eventoId') ?? '',
  );
  readonly visualizacao = signal<Visualizacao>('mapa');
  readonly plantaV4 = signal(this.lerPlantaV4());

  readonly filtroIdentificacao = signal('');
  readonly filtroTipo = signal<TipoAssento | ''>('');
  readonly filtroSituacao = signal<SituacaoNoEvento | ''>('');
  readonly pagina = signal(1);
  readonly porPagina = signal(10);

  readonly bloqueios = signal<BloqueioDto[]>([]);
  readonly carregandoBloqueios = signal(false);
  readonly erroBloqueios = signal<string | null>(null);
  readonly erroEventos = signal<string | null>(null);

  readonly mapa = signal<MapaAssentoDto[] | null>(null);
  readonly carregandoMapa = signal(false);
  readonly erroMapa = signal<string | null>(null);
  readonly selecionados = signal<ReadonlySet<string>>(new Set());
  readonly zoom = signal(1);
  readonly rotacaoMapa = signal(0);
  private readonly ultimoSelecionado = signal<string | null>(null);

  readonly podeCriar = computed(() => this.authService.hasRole(ASSENTO_ROLES.create));
  readonly podeEditar = computed(() => this.authService.hasRole(ASSENTO_ROLES.update));
  readonly podeEditarFisico = computed(
    () => this.modo() === 'estrutura' && this.podeEditar(),
  );
  readonly podeBloquear = computed(() => this.authService.hasRole(ASSENTO_ROLES.blockCreate));
  readonly podeLerBloqueios = computed(() => this.authService.hasRole(ASSENTO_ROLES.blockRead));
  readonly podeEditarBloqueio = computed(() => this.authService.hasRole(ASSENTO_ROLES.blockUpdate));
  readonly podeDesbloquear = computed(() => this.authService.hasRole(ASSENTO_ROLES.blockUnlock));

  readonly total = computed(() => this.catalogo().length);
  readonly totalSimples = computed(
    () => this.catalogo().filter((assento) => assento.tipo === 'SIMPLES').length,
  );
  readonly totalDuplos = computed(
    () => this.catalogo().filter((assento) => assento.tipo === 'DUPLO').length,
  );
  readonly totalCadeirantes = computed(
    () => this.catalogo().filter((assento) => assento.tipo === 'CADEIRANTE').length,
  );
  readonly totalPreferenciais = computed(
    () => this.catalogo().filter((assento) => assento.preferencial).length,
  );
  readonly totalOcupados = computed(
    () => this.catalogo().filter((assento) => assento.situacao === 'OCUPADO').length,
  );
  readonly totalBloqueados = computed(() => {
    if (!this.eventoId()) {
      return this.bloqueios().length;
    }
    return this.catalogo().filter(
      (assento) =>
        assento.situacao === 'BLOQUEADO_MANUTENCAO' || assento.situacao === 'BLOQUEADO_RESERVA',
    ).length;
  });
  readonly totalLivres = computed(() => {
    if (!this.eventoId()) {
      return Math.max(0, this.total() - this.bloqueios().length);
    }
    return this.catalogo().filter((assento) => assento.situacao === 'DISPONIVEL').length;
  });
  readonly totalSelecionados = computed(() => this.selecionados().size);
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly mensagemErro = computed(() => this.erro() ?? this.erroBloqueios() ?? this.erroEventos());

  readonly eventoAtual = computed(() => {
    const id = this.eventoId();
    if (!id) {
      return null;
    }
    return (
      this.eventos().find((evento) => evento.id === id) ??
      (this.eventoDetalhe()?.id === id ? this.eventoDetalhe() : null)
    );
  });

  readonly etiquetaEventoAtual = computed(() => {
    const atual = this.eventoAtual();
    return atual ? formatarEtiquetaEvento(atual) : null;
  });

  readonly linkVoltar = computed<{
    rotulo: string;
    comandos: string[];
    queryParams?: Record<string, string>;
  } | null>(() => {
    if (this.modo() !== 'evento') {
      return null;
    }
    const origem = this.voltarOrigem();
    const id = this.eventoId();
    if (origem === 'bilheteria') {
      return {
        rotulo: '← Voltar para bilheteria',
        comandos: ['/ingressos/emitir'],
        queryParams: id ? { eventoId: id } : undefined,
      };
    }
    if (origem === 'evento-do-dia') {
      return {
        rotulo: '← Voltar para Bilheteria (Evento do Dia)',
        comandos: ['/evento-do-dia'],
      };
    }
    return {
      rotulo: '← Voltar para Eventos',
      comandos: ['/eventos'],
    };
  });

  readonly assentosFiltrados = computed(() => {
    const termo = this.filtroIdentificacao().trim().toUpperCase();
    const tipo = this.filtroTipo();
    const situacao = this.filtroSituacao();

    return this.catalogo().filter((assento) => {
      if (termo && !assento.identificacao.toUpperCase().includes(termo)) {
        return false;
      }
      if (tipo && assento.tipo !== tipo) {
        return false;
      }
      if (situacao && assento.situacao !== situacao) {
        return false;
      }
      return true;
    });
  });

  readonly totalFiltrado = computed(() => this.assentosFiltrados().length);
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.totalFiltrado() / this.porPagina())),
  );
  readonly paginaAtual = computed(() => {
    const inicio = (this.pagina() - 1) * this.porPagina();
    return this.assentosFiltrados().slice(inicio, inicio + this.porPagina());
  });
  readonly intervaloInicio = computed(() =>
    this.totalFiltrado() === 0 ? 0 : (this.pagina() - 1) * this.porPagina() + 1,
  );
  readonly intervaloFim = computed(() =>
    Math.min(this.pagina() * this.porPagina(), this.totalFiltrado()),
  );

  readonly mapaPorChave = computed(() => {
    const mapa = this.mapa() ?? [];
    return new Map(mapa.map((assento) => [`${assento.fila}:${assento.numero}`, assento]));
  });

  readonly catalogoPorChave = computed(() => {
    return new Map(
      this.catalogo().map((assento) => [`${assento.fila}:${assento.numero}`, assento]),
    );
  });

  readonly assentosMapa = computed<AssentoMapaView[]>(() => {
    const mapa = this.mapaPorChave();
    const catalogo = this.catalogoPorChave();
    const bloqueios = this.bloqueioPorAssento();
    return this.layout()
      .filter((assento) => assento.exibirNoMapa)
      .map((assento) => {
        const chave = `${assento.fila}:${assento.numero}`;
        const assentoCatalogo = catalogo.get(chave);
        const bloqueio = assentoCatalogo ? bloqueios.get(assentoCatalogo.id) : undefined;
        const situacaoMapa = mapa.get(chave)?.situacao;
        const situacao: SituacaoNoEvento =
          situacaoMapa ??
          (bloqueio
            ? bloqueio.motivo === 'MANUTENCAO'
              ? 'BLOQUEADO_MANUTENCAO'
              : 'BLOQUEADO_RESERVA'
            : 'DISPONIVEL');
        return {
          layout: assento,
          assentoId: assentoCatalogo?.id ?? null,
          situacao,
          bloqueioId: mapa.get(chave)?.bloqueioId ?? bloqueio?.id ?? null,
        };
      });
  });

  readonly selecionadosDetalhes = computed(() => {
    const ids = this.selecionados();
    return this.catalogo().filter((assento) => ids.has(assento.id));
  });

  readonly identificacoesSelecionadas = computed(() =>
    this.selecionadosDetalhes().map((assento) => assento.identificacao),
  );

  readonly bloqueioPorAssento = computed(() => {
    return new Map(this.bloqueios().map((bloqueio) => [bloqueio.assentoId, bloqueio]));
  });

  ngOnInit(): void {
    this.route?.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const paramId = params.get('eventoId') ?? '';
        if (paramId && paramId !== this.eventoId()) {
          this.modo.set('evento');
          this.eventoId.set(paramId);
          this.selecionados.set(new Set());
          void this.carregarEventoDetalhe(paramId);
          void this.carregarCatalogo();
          void this.carregarMapa();
        }
      });

    this.route?.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((query) => {
        this.voltarOrigem.set(query.get('voltar'));
      });

    if (this.modo() === 'evento' && this.eventoId()) {
      void this.carregarEventoDetalhe(this.eventoId());
      void this.carregarMapa();
    } else {
      void this.carregarEventos();
    }
    void this.carregarLayout();
    void this.carregarCatalogo();
    void this.carregarBloqueios();
  }

  async carregarEventoDetalhe(id: string): Promise<void> {
    if (!id || typeof this.eventosService.buscarPorId !== 'function') {
      return;
    }
    try {
      this.eventoDetalhe.set(
        await firstValueFrom(this.eventosService.buscarPorId(id)),
      );
    } catch {
      this.eventoDetalhe.set(null);
    }
  }

  async carregarEventos(): Promise<void> {
    this.erroEventos.set(null);
    try {
      this.eventos.set(await firstValueFrom(this.eventosService.listarFuturos()));
    } catch (error) {
      this.eventos.set([]);
      this.erroEventos.set(this.errorHandler.classifyError(error).message);
    }
  }

  async carregarLayout(): Promise<void> {
    try {
      this.layout.set(await firstValueFrom(this.assentosService.consultarLayout()));
    } catch (error) {
      this.erro.set(this.errorHandler.classifyError(error).message);
    }
  }

  async carregarCatalogo(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const eventoId = this.eventoId() || undefined;
      const primeira = await firstValueFrom(
        this.assentosService.listar({ page: 1, limit: 100, eventoId }),
      );
      const paginas = Math.ceil(primeira.total / 100);
      const restantes = await Promise.all(
        Array.from({ length: Math.max(0, paginas - 1) }, (_, indice) =>
          firstValueFrom(
            this.assentosService.listar({
              page: indice + 2,
              limit: 100,
              eventoId,
            }),
          ),
        ),
      );
      this.catalogo.set([...primeira.items, ...restantes.flatMap((pagina) => pagina.items)]);
      this.pagina.set(1);
    } catch (error) {
      this.erro.set(this.errorHandler.classifyError(error).message);
    } finally {
      this.carregando.set(false);
    }
  }

  async carregarBloqueios(): Promise<void> {
    if (!this.podeLerBloqueios()) {
      this.bloqueios.set([]);
      return;
    }
    this.carregandoBloqueios.set(true);
    this.erroBloqueios.set(null);
    try {
      const primeira = await firstValueFrom(
        this.assentosService.listarBloqueios({
          ativo: true,
          page: 1,
          limit: 100,
        }),
      );
      const paginas = Math.ceil(primeira.total / 100);
      const restantes = await Promise.all(
        Array.from({ length: Math.max(0, paginas - 1) }, (_, indice) =>
          firstValueFrom(
            this.assentosService.listarBloqueios({
              ativo: true,
              page: indice + 2,
              limit: 100,
            }),
          ),
        ),
      );
      this.bloqueios.set([...primeira.items, ...restantes.flatMap((pagina) => pagina.items)]);
    } catch (error) {
      this.erroBloqueios.set(this.errorHandler.classifyError(error).message);
    } finally {
      this.carregandoBloqueios.set(false);
    }
  }

  async carregarMapa(): Promise<void> {
    const eventoId = this.eventoId();
    if (!eventoId) {
      this.mapa.set(null);
      return;
    }
    this.carregandoMapa.set(true);
    this.erroMapa.set(null);
    try {
      const mapa = await firstValueFrom(this.assentosService.consultarMapa(eventoId));
      this.mapa.set(mapa.assentos);
    } catch (error) {
      this.mapa.set(null);
      this.erroMapa.set(this.errorHandler.classifyError(error).message);
    } finally {
      this.carregandoMapa.set(false);
    }
  }

  onEventoChange(event: Event): void {
    this.eventoId.set((event.target as HTMLSelectElement).value);
    this.filtroSituacao.set('');
    this.pagina.set(1);
    this.selecionados.set(new Set());
    void this.carregarCatalogo();
    void this.carregarMapa();
  }

  onVisualizacaoChange(visualizacao: Visualizacao): void {
    this.visualizacao.set(visualizacao);
    if (visualizacao === 'mapa' && this.eventoId() && !this.mapa()) {
      void this.carregarMapa();
    }
  }

  diminuirZoom(): void {
    this.zoom.update((valor) => Math.max(0.6, Math.round((valor - 0.1) * 10) / 10));
  }

  aumentarZoom(): void {
    this.zoom.update((valor) => Math.min(1.4, Math.round((valor + 0.1) * 10) / 10));
  }

  ajustarZoom(): void {
    this.zoom.set(1);
  }

  girarMapa(): void {
    this.rotacaoMapa.update((valor) => (valor + 90) % 360);
  }

  @HostListener('document:keydown', ['$event'])
  onAtalhoRotacao(event: KeyboardEvent): void {
    if (
      !this.plantaV4() ||
      this.visualizacao() !== 'mapa' ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.key.toLowerCase() !== 'r'
    ) {
      return;
    }

    const alvo = event.target as HTMLElement | null;
    const digitando =
      alvo?.tagName === 'INPUT' ||
      alvo?.tagName === 'TEXTAREA' ||
      alvo?.tagName === 'SELECT' ||
      alvo?.isContentEditable;

    if (digitando) {
      return;
    }

    event.preventDefault();
    this.girarMapa();
  }

  onFiltroIdentificacaoInput(event: Event): void {
    this.filtroIdentificacao.set((event.target as HTMLInputElement).value);
    this.pagina.set(1);
  }

  onFiltroTipoChange(event: Event): void {
    this.filtroTipo.set((event.target as HTMLSelectElement).value as TipoAssento | '');
    this.pagina.set(1);
  }

  onFiltroSituacaoChange(event: Event): void {
    this.filtroSituacao.set((event.target as HTMLSelectElement).value as SituacaoNoEvento | '');
    this.pagina.set(1);
  }

  pesquisar(): void {
    this.pagina.set(1);
  }

  onPorPaginaChange(event: Event): void {
    this.porPagina.set(Number((event.target as HTMLSelectElement).value));
    this.pagina.set(1);
  }

  limparFiltros(): void {
    this.filtroIdentificacao.set('');
    this.filtroTipo.set('');
    this.filtroSituacao.set('');
    this.pagina.set(1);
  }

  paginaAnterior(): void {
    this.pagina.update((valor) => Math.max(1, valor - 1));
  }

  proximaPagina(): void {
    this.pagina.update((valor) => Math.min(this.totalPaginas(), valor + 1));
  }

  abrirNovoAssento(tipoInicial?: TipoAssento): void {
    const data: AssentoFormModalData = { mode: 'create', tipoInicial };
    this.dialogService
      .open<AssentoFormModalResult, AssentoFormModalData>(AssentoFormModalComponent, {
        data,
        width: '560px',
        panelClass: 'assentos-dialog',
      })
      .closed.subscribe((resultado) => {
        if (!resultado?.saved) {
          return;
        }
        void this.recarregarDados();
        if (resultado.continuar) {
          this.abrirNovoAssento(resultado.tipo);
        }
      });
  }

  abrirSequencia(): void {
    this.dialogService
      .open<boolean, undefined>(SequenciaFormModalComponent, {
        width: '680px',
        panelClass: 'assentos-dialog',
      })
      .closed.subscribe((salvou) => {
        if (salvou) {
          void this.recarregarDados();
        }
      });
  }

  abrirEdicaoAssento(assento: AssentoDto): void {
    this.assentosService.detalhar(assento.id).subscribe({
      next: (detalhe) => {
        const data: AssentoFormModalData = {
          mode: 'edit',
          assento: detalhe,
        };
        this.dialogService
          .open<AssentoFormModalResult, AssentoFormModalData>(AssentoFormModalComponent, {
            data,
            width: '560px',
            panelClass: 'assentos-dialog',
          })
          .closed.subscribe((resultado) => {
            if (resultado?.saved) {
              void this.recarregarDados();
            }
          });
      },
      error: (error: unknown) => {
        this.toastService.error(this.errorHandler.classifyError(error).message);
      },
    });
  }

  abrirBloqueio(assentoIds: string[], eventoIdSelecionado?: string): void {
    const assentos = this.catalogo()
      .filter((assento) => assentoIds.includes(assento.id))
      .map((assento) => ({
        id: assento.id,
        identificacao: assento.identificacao,
      }));
    if (assentos.length === 0) {
      return;
    }

    const eventoSelecionado = this.eventoAtual();
    const travarEvento = this.modo() === 'evento' && Boolean(this.eventoId());
    const travarGlobal = this.modo() === 'estrutura' && !this.eventoId();

    const data: BloqueioFormModalData = {
      mode: 'create',
      assentos,
      eventos: this.eventos(),
      eventoIdSelecionado: eventoIdSelecionado ?? (this.eventoId() || undefined),
      travarEvento,
      travarGlobal,
      eventoSelecionado,
    };
    this.dialogService
      .open<boolean, BloqueioFormModalData>(BloqueioFormModalComponent, {
        data,
        width: '620px',
        panelClass: 'assentos-dialog',
      })
      .closed.subscribe((salvou) => {
        if (salvou) {
          this.selecionados.set(new Set());
          void this.recarregarDados();
        }
      });
  }

  abrirEdicaoBloqueio(bloqueio: BloqueioDto): void {
    const assento = this.catalogo().find((item) => item.id === bloqueio.assentoId);
    const data: BloqueioFormModalData = {
      mode: 'edit',
      bloqueio,
      identificacao: assento?.identificacao ?? bloqueio.assentoId,
      eventos: this.eventos(),
      travarEvento: this.modo() === 'evento',
      travarGlobal: this.modo() === 'estrutura' && bloqueio.abrangencia === 'TODOS',
      eventoSelecionado: this.eventoAtual(),
    };
    this.dialogService
      .open<boolean, BloqueioFormModalData>(BloqueioFormModalComponent, {
        data,
        width: '620px',
        panelClass: 'assentos-dialog',
      })
      .closed.subscribe((salvou) => {
        if (salvou) {
          void this.recarregarDados();
        }
      });
  }

  abrirDesbloqueio(bloqueio: BloqueioDto): void {
    const assento = this.catalogo().find((item) => item.id === bloqueio.assentoId);
    const evento = this.eventos().find((item) => item.id === bloqueio.eventoId);
    const data: DesbloqueioModalData = {
      bloqueio,
      identificacao: assento?.identificacao ?? bloqueio.assentoId,
      eventoNome: evento?.nome ?? 'Todos os eventos',
    };
    this.dialogService
      .open<boolean, DesbloqueioModalData>(DesbloqueioModalComponent, {
        data,
        width: '520px',
        panelClass: 'assentos-dialog',
      })
      .closed.subscribe((desbloqueou) => {
        if (desbloqueou) {
          void this.recarregarDados();
        }
      });
  }

  bloquearSelecionados(): void {
    this.abrirBloqueio(Array.from(this.selecionados()));
  }

  aoClicarAssentoMapa(assento: AssentoMapaView, intervalo = false): void {
    if (assento.situacao === 'DISPONIVEL') {
      if (this.podeBloquear() && assento.assentoId) {
        this.selecionarComIntervalo(assento.assentoId, intervalo);
      }
      return;
    }

    if (assento.bloqueioId) {
      const bloqueio = this.bloqueios().find((item) => item.id === assento.bloqueioId);
      if (bloqueio) {
        if (this.modo() === 'evento' && bloqueio.abrangencia === 'TODOS') {
          this.toastService.info(
            'Bloqueio físico global — gerenciado em Estrutura do Teatro.',
          );
          return;
        }
        if (this.podeEditarBloqueio()) {
          this.abrirEdicaoBloqueio(bloqueio);
        } else if (this.podeDesbloquear()) {
          this.abrirDesbloqueio(bloqueio);
        }
      }
    }
  }

  aoSelecionarFileira(fila: string): void {
    if (!this.podeBloquear()) {
      return;
    }

    const ids = this.assentosMapa()
      .filter(
        (assento) =>
          assento.layout.fila === fila &&
          assento.situacao === 'DISPONIVEL' &&
          assento.assentoId !== null,
      )
      .map((assento) => assento.assentoId)
      .filter((id): id is string => id !== null);

    if (ids.length === 0) {
      return;
    }

    const atuais = this.selecionados();
    const todosSelecionados = ids.every((id) => atuais.has(id));
    this.selecionados.update((selecao) => {
      const proximos = new Set(selecao);
      for (const id of ids) {
        if (todosSelecionados) {
          proximos.delete(id);
        } else {
          proximos.add(id);
        }
      }
      return proximos;
    });
    this.ultimoSelecionado.set(todosSelecionados ? null : (ids.at(-1) ?? null));
  }

  toggleSelecao(assentoId: string): void {
    this.selecionados.update((atuais) => {
      const proximos = new Set(atuais);
      if (proximos.has(assentoId)) {
        proximos.delete(assentoId);
      } else {
        proximos.add(assentoId);
      }
      return proximos;
    });
    this.ultimoSelecionado.set(assentoId);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.limparSelecao();
  }

  private selecionarComIntervalo(assentoId: string, intervalo: boolean): void {
    const ultimo = this.ultimoSelecionado();
    if (!intervalo || !ultimo || ultimo === assentoId) {
      this.toggleSelecao(assentoId);
      return;
    }

    const ordenados = this.assentosMapa()
      .map((assento) => assento.assentoId)
      .filter((id): id is string => id !== null);
    const inicio = ordenados.indexOf(ultimo);
    const fim = ordenados.indexOf(assentoId);
    if (inicio < 0 || fim < 0) {
      this.toggleSelecao(assentoId);
      return;
    }

    const [menor, maior] = inicio < fim ? [inicio, fim] : [fim, inicio];
    this.selecionados.update((atuais) => {
      const proximos = new Set(atuais);
      for (const id of ordenados.slice(menor, maior + 1)) {
        proximos.add(id);
      }
      return proximos;
    });
    this.ultimoSelecionado.set(assentoId);
  }

  estaSelecionado(assentoId: string | null): boolean {
    return assentoId !== null && this.selecionados().has(assentoId);
  }

  removerDaSelecao(assentoId: string): void {
    this.selecionados.update((atuais) => {
      const proximos = new Set(atuais);
      proximos.delete(assentoId);
      return proximos;
    });
  }

  limparSelecao(): void {
    this.selecionados.set(new Set());
    this.ultimoSelecionado.set(null);
  }

  rotuloTipo(tipo: TipoAssento): string {
    switch (tipo) {
      case 'SIMPLES':
        return 'Simples';
      case 'DUPLO':
        return 'Duplo';
      case 'CADEIRANTE':
        return 'Cadeirante';
    }
  }

  filtrosAtivos(): string {
    const filtros: string[] = [];
    if (this.filtroIdentificacao().trim()) {
      filtros.push(`identificação "${this.filtroIdentificacao().trim()}"`);
    }
    if (this.filtroTipo()) {
      filtros.push(`tipo ${this.rotuloTipo(this.filtroTipo() as TipoAssento)}`);
    }
    if (this.filtroSituacao()) {
      filtros.push(`situação ${this.rotuloSituacao(this.filtroSituacao() as SituacaoNoEvento)}`);
    }
    return filtros.length > 0 ? filtros.join(', ') : 'nenhum';
  }

  rotuloSituacao(situacao: SituacaoNoEvento | undefined): string {
    switch (situacao) {
      case 'OCUPADO':
        return 'Ocupado';
      case 'BLOQUEADO_MANUTENCAO':
        return 'Bloqueado · manutenção';
      case 'BLOQUEADO_RESERVA':
        return 'Bloqueado · reserva';
      case 'DISPONIVEL':
        return 'Disponível';
      default:
        return '—';
    }
  }

  varianteSituacao(
    situacao: SituacaoNoEvento | undefined,
  ): 'success' | 'warning' | 'info' | 'destructive' | 'secondary' {
    switch (situacao) {
      case 'OCUPADO':
        return 'destructive';
      case 'BLOQUEADO_MANUTENCAO':
        return 'warning';
      case 'BLOQUEADO_RESERVA':
        return 'info';
      case 'DISPONIVEL':
        return 'success';
      default:
        return 'secondary';
    }
  }

  nomeEvento(eventoId: string | null): string {
    if (!eventoId) {
      return 'Todos os eventos';
    }
    const encontrado =
      this.eventos().find((evento) => evento.id === eventoId) ??
      (this.eventoDetalhe()?.id === eventoId ? this.eventoDetalhe() : null);
    return encontrado ? formatarEtiquetaEvento(encontrado) : eventoId;
  }

  private lerPlantaV4(): boolean {
    if (typeof window === 'undefined') {
      return true;
    }
    return new URLSearchParams(window.location.search).get('mapa') !== 'v3';
  }

  private async recarregarDados(): Promise<void> {
    await Promise.all([this.carregarCatalogo(), this.carregarBloqueios()]);
    if (this.eventoId()) {
      await this.carregarMapa();
    }
  }
}
