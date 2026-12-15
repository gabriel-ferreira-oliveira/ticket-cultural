import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnDestroy,
  OnInit,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  Subject,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
} from 'rxjs';
import {
  ASSENTO_ROLES,
  NECESSIDADES_OPERACIONAIS,
  mascararCpfUltimos3,
  type AssentoDto,
  type CriarDependenteRapidoDto,
  type CriarEspectadorRapidoDto,
  type EmitirIngressoDto,
  type EspectadorResumoDto,
  type EventoResumoDto,
  type LayoutAssentoDto,
  type MapaAssentoDto,
  type NecessidadeOperacional,
} from '@repo/utils';
import {
  LIMITE_INGRESSOS,
  sugerirGrupo,
  type AssentoSugestao,
} from '../../core/ingressos/sugestao-ingressos';
import { AuthService } from '../../core/auth/auth.service';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { AssentosService } from '../assentos/assentos.service';
import type {
  AssentoMapaView,
  ContextoAssentoMapa,
} from '../assentos/assento-mapa.component';
import {
  BloqueioFormModalComponent,
  type BloqueioFormModalData,
} from '../assentos/bloqueio-form-modal.component';
import {
  DesbloqueioModalComponent,
  type DesbloqueioModalData,
} from '../assentos/desbloqueio-modal.component';
import type { EventoResumo } from '../assentos/eventos.service';
import { MapaSelecaoAssentosComponent } from '../assentos/mapa-selecao-assentos.component';
import { gerarPlanta } from '../assentos/assento-planta.component.geometry';
import { EventoAtivoService } from '../eventos/evento-ativo.service';
import { DestaqueTvService } from './destaque-tv.service';
import { EspectadoresIngressoService } from './espectadores-ingresso.service';
import { EventosDisponiveisService } from './eventos-disponiveis.service';
import { IngressosService } from './ingressos.service';

const NECESSIDADE_LABEL: Record<string, string> = {
  CADEIRANTE: 'Cadeirante',
  OBESIDADE: 'Obesidade (assento duplo)',
  FISICA: 'Física (cadeirante ou duplo)',
};

@Component({
  selector: 'app-emissao-page',
  standalone: true,
  imports: [
    MapaSelecaoAssentosComponent,
    ButtonComponent,
    BadgeComponent,
    DatePipe,
  ],
  templateUrl: './emissao-page.component.html',
  styleUrl: './emissao-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmissaoPageComponent implements OnInit, OnDestroy {
  private readonly eventosService = inject(EventosDisponiveisService);
  private readonly espectadoresService = inject(EspectadoresIngressoService);
  private readonly ingressosService = inject(IngressosService);
  private readonly assentosService = inject(AssentosService);
  private readonly cepService = inject(CepApiService);
  private readonly destaque = inject(DestaqueTvService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly auth = inject(AuthService, { optional: true });
  private readonly dialogService = inject(UiDialogService, { optional: true });
  private readonly eventoAtivoService = inject(EventoAtivoService, {
    optional: true,
  });
  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastService);

  readonly necessidades = NECESSIDADES_OPERACIONAIS.map((value) => ({
    value,
    label: NECESSIDADE_LABEL[value] ?? value,
  }));
  readonly limite = LIMITE_INGRESSOS;
  readonly hoje = new Date().toISOString().slice(0, 10);

  readonly eventos = signal<EventoResumoDto[]>([]);
  readonly eventosDesempate = signal<EventoResumoDto[]>([]);
  readonly bilheteriaFechada = signal(false);
  readonly carregandoEventos = signal(false);
  readonly proximoEventoHoje = signal<{
    id: string;
    titulo: string;
    inicio: string;
    aberturaEm: string;
  } | null>(null);
  readonly evento = signal<EventoResumoDto | null>(null);
  readonly busca = signal('');
  readonly resultados = signal<EspectadorResumoDto[]>([]);
  readonly buscando = signal(false);
  readonly buscaSemResultados = signal(false);
  readonly espectador = signal<EspectadorResumoDto | null>(null);
  readonly dependentesSelecionados = signal<ReadonlySet<number>>(new Set());

  readonly layout = signal<LayoutAssentoDto[]>([]);
  readonly catalogo = signal<AssentoDto[]>([]);
  readonly mapa = signal<MapaAssentoDto[] | null>(null);
  readonly carregandoMapa = signal(false);
  readonly selecionados = signal<ReadonlySet<string>>(new Set());
  readonly selecaoValida = signal(true);
  readonly sugestaoMensagem = signal<string | null>(null);
  readonly erro = signal<string | null>(null);
  readonly confirmando = signal(false);
  readonly menuContexto = signal<{
    assento: AssentoMapaView;
    x: number;
    y: number;
  } | null>(null);

  private readonly agoraMs = signal(Date.now());
  private readonly buscaSubject = new Subject<string>();
  private relogioTimer: ReturnType<typeof setInterval> | null = null;
  private sugestaoAplicadaPara: readonly AssentoSugestao[] | null = null;
  private sugestaoAplicadaN = 0;

  readonly espFormAberto = signal(false);
  readonly espErro = signal<string | null>(null);
  readonly espSalvando = signal(false);
  readonly novoNome = signal('');
  readonly novoCpf = signal('');
  readonly novoNascimento = signal('');
  readonly novoTelefone = signal('');
  readonly novoEmail = signal('');
  readonly novoCep = signal('');
  readonly novoEndereco = signal('');
  readonly novoBairro = signal('');
  readonly novoNecessidade = signal<NecessidadeOperacional | ''>('');
  readonly espConsultandoCep = signal(false);
  private consultaCepAtual = 0;

  readonly depFormAberto = signal(false);
  readonly depErro = signal<string | null>(null);
  readonly depSalvando = signal(false);
  readonly depNome = signal('');
  readonly depNascimento = signal('');
  readonly depGrau = signal('');
  readonly depNecessidade = signal<NecessidadeOperacional | ''>('');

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

  readonly n = computed(() => 1 + this.dependentesSelecionados().size);

  readonly dependentesSelecionadosArray = computed(() => {
    const selecionados = this.dependentesSelecionados();
    return (this.espectador()?.dependentes ?? []).filter((dependente) =>
      selecionados.has(dependente.id),
    );
  });

  readonly resumoAssentos = computed(() => {
    const dependentes = this.dependentesSelecionadosArray();
    const porId = new Map(
      this.assentosView()
        .filter((assento) => assento.assentoId !== null)
        .map((assento) => [assento.assentoId as string, assento]),
    );

    return [...this.selecionados()].map((id, indice) => {
      const view = porId.get(id);
      return {
        assentoId: id,
        identificacao: view
          ? `${view.layout.fila}${view.layout.numero}`
          : id,
        nome:
          indice === 0
            ? this.espectador()?.nome ?? 'Titular'
            : dependentes[indice - 1]?.nome ?? 'Dependente',
      };
    });
  });

  readonly proximoEvento = computed<EventoResumoDto | null>(() => {
    const agora = this.agoraMs();
    const futuros = [...this.eventos()]
      .filter((item) => new Date(item.inicio).getTime() >= agora)
      .sort(
        (a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime(),
      );
    return futuros[0] ?? this.eventos()[0] ?? null;
  });

  readonly contagemRegressiva = computed<{
    texto: string;
    alertaUrgente: boolean;
  } | null>(() => {
    const ev = this.evento();
    if (!ev || !ev.janelaEmissaoAberta) {
      return null;
    }

    const limiteMs =
      new Date(ev.inicio).getTime() +
      (ev.toleranciaEmissaoMinutos ?? 0) * 60_000;
    const restanteMs = limiteMs - this.agoraMs();
    if (Number.isNaN(limiteMs) || restanteMs <= 0) {
      return null;
    }

    const totalSeg = Math.floor(restanteMs / 1000);
    const horas = Math.floor(totalSeg / 3600);
    const minutos = Math.floor((totalSeg % 3600) / 60);
    const segundos = totalSeg % 60;
    const pad = (valor: number) => String(valor).padStart(2, '0');
    const texto =
      horas > 0
        ? `Fecha em ${horas}h ${pad(minutos)}m`
        : `Fecha em ${pad(minutos)}m ${pad(segundos)}s`;

    return {
      texto,
      alertaUrgente: restanteMs <= 15 * 60_000,
    };
  });

  readonly sugestaoAtualIds = computed<ReadonlySet<string>>(() => {
    const grupo = sugerirGrupo(this.assentosSugestao(), this.n());
    return new Set((grupo ?? []).map((item) => item.id));
  });

  readonly selecaoDivergeDaSugestao = computed(() => {
    const sugeridos = this.sugestaoAtualIds();
    if (sugeridos.size === 0) {
      return false;
    }
    const atuais = this.selecionados();
    return (
      atuais.size !== sugeridos.size ||
      [...sugeridos].some((id) => !atuais.has(id))
    );
  });

  readonly cpfDigitadoParaCadastro = computed<string | null>(() => {
    const digitos = this.busca().replace(/\D/g, '');
    return digitos.length === 11 ? digitos : null;
  });

  readonly podeConfirmar = computed(() => {
    const titular = this.espectador();
    const evento = this.evento();
    return (
      titular !== null &&
      evento !== null &&
      evento.janelaEmissaoAberta === true &&
      this.selecionados().size === this.n() &&
      this.dependentesSelecionados().size === this.n() - 1 &&
      this.selecaoValida() &&
      !this.confirmando()
    );
  });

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

    this.buscaSubject
      .pipe(
        map((valor) => valor.trim()),
        debounceTime(250),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((termo) => {
        if (termo.length < 3) {
          this.resultados.set([]);
          this.buscaSemResultados.set(false);
          return;
        }

        this.executarBusca(termo, false);
      });
  }

  ngOnInit(): void {
    this.agoraMs.set(Date.now());
    this.relogioTimer = setInterval(() => {
      this.agoraMs.set(Date.now());
    }, 1000);

    if (this.route?.queryParamMap) {
      this.route.queryParamMap
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((params) => {
          this.carregarSessoes(params.get('eventoId'));
        });
      return;
    }

    this.carregarSessoes(
      this.route?.snapshot.queryParamMap.get('eventoId') ?? null,
    );
  }

  carregarSessoes(
    eventoIdParam: string | null =
      this.route?.snapshot.queryParamMap.get('eventoId') ?? null,
  ): void {
    this.carregandoEventos.set(true);
    this.erro.set(null);
    this.proximoEventoHoje.set(null);
    this.eventosDesempate.set([]);

    this.eventosService.listar().subscribe({
      next: (eventos) => {
        this.carregandoEventos.set(false);
        this.eventos.set(eventos);
        if (eventoIdParam) {
          const alvo =
            eventos.find(
              (item) =>
                item.id === eventoIdParam && item.janelaEmissaoAberta === true,
            ) ?? null;
          if (alvo) {
            this.ativarEvento(alvo);
            return;
          }
        }

        const abertos = eventos.filter((item) => item.janelaEmissaoAberta);
        if (abertos.length === 1) {
          this.ativarEvento(abertos[0]);
          return;
        }

        if (abertos.length >= 2) {
          this.eventosDesempate.set(abertos);
          this.bilheteriaFechada.set(false);
          this.evento.set(null);
          return;
        }

        this.evento.set(null);
        this.bilheteriaFechada.set(true);
        this.consultarProximoEventoHoje();
      },
      error: (erro: unknown) => {
        this.carregandoEventos.set(false);
        this.erro.set(this.mensagemErro(erro));
      },
    });
  }

  private consultarProximoEventoHoje(): void {
    if (!this.eventoAtivoService) {
      return;
    }
    if (this.auth && !this.auth.hasRole('eventos:ver-ativo')) {
      return;
    }

    this.eventoAtivoService.consultar().subscribe({
      next: (resposta) => {
        const proximo = resposta.proximoEvento;
        if (proximo) {
          this.proximoEventoHoje.set({
            id: proximo.evento.id,
            titulo: proximo.evento.titulo,
            inicio: proximo.evento.data_horario_inicio,
            aberturaEm: proximo.aberturaEm,
          });
        } else if (resposta.eventoAtivo) {
          this.carregarSessoes();
        }
      },
      error: () => {
        // Estado fechado da bilheteria permanece íntegro mesmo se a consulta auxiliar falhar.
      },
    });
  }

  ngOnDestroy(): void {
    if (this.relogioTimer) {
      clearInterval(this.relogioTimer);
      this.relogioTimer = null;
    }
    this.destaque.limpar();
  }

  podeBloquear(): boolean {
    return this.auth?.hasRole(ASSENTO_ROLES.blockCreate) ?? false;
  }

  podeDesbloquear(): boolean {
    return this.auth?.hasRole(ASSENTO_ROLES.blockUnlock) ?? false;
  }

  podeGerenciarAssentos(): boolean {
    return this.auth?.hasRole(ASSENTO_ROLES.read) ?? false;
  }

  podeVerEventos(): boolean {
    return this.auth?.hasRole('eventos:read') ?? true;
  }

  ehAssentoBloqueado(situacao: AssentoMapaView['situacao']): boolean {
    return (
      situacao === 'BLOQUEADO_MANUTENCAO' || situacao === 'BLOQUEADO_RESERVA'
    );
  }

  selecionarEventoDesempate(evento: EventoResumoDto): void {
    this.ativarEvento(evento);
  }

  voltarDesempate(): void {
    this.evento.set(null);
    this.selecionados.set(new Set());
    this.mapa.set(null);
    this.destaque.limpar();
  }

  private ativarEvento(evento: EventoResumoDto): void {
    this.bilheteriaFechada.set(false);
    this.evento.set(evento);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.sugestaoAplicadaPara = null;
    this.sugestaoAplicadaN = 0;
    void this.carregarMapa();
  }

  private async carregarMapa(): Promise<void> {
    const evento = this.evento();
    if (!evento) return;

    this.carregandoMapa.set(true);
    this.erro.set(null);
    try {
      const [layout, catalogo, mapa] = await Promise.all([
        firstValueFrom(this.assentosService.consultarLayout()),
        firstValueFrom(this.assentosService.listarTodos()),
        firstValueFrom(this.assentosService.consultarMapa(evento.id)),
      ]);
      this.layout.set(layout);
      this.catalogo.set(catalogo);
      this.mapa.set(mapa.assentos);
    } catch (erro) {
      this.erro.set(this.mensagemErro(erro));
    } finally {
      this.carregandoMapa.set(false);
    }
  }

  onBusca(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.busca.set(valor);
    if (valor.trim().length < 3) {
      this.resultados.set([]);
      this.buscaSemResultados.set(false);
    }
    this.buscaSubject.next(valor);
  }

  pesquisar(): void {
    const termo = this.busca().trim();
    if (!termo) {
      this.erro.set('Informe o CPF ou o nome do espectador');
      return;
    }

    this.executarBusca(termo, true);
  }

  private executarBusca(termo: string, selecionarSeUnico: boolean): void {
    this.buscando.set(true);
    this.erro.set(null);
    this.espectadoresService.buscar(termo).subscribe({
      next: (resultados) => {
        this.buscando.set(false);
        this.resultados.set(resultados);
        this.buscaSemResultados.set(resultados.length === 0);
        if (selecionarSeUnico && resultados.length === 1) {
          this.selecionarEspectador(resultados[0]);
        }
      },
      error: (erro: unknown) => {
        this.buscando.set(false);
        this.erro.set(this.mensagemErro(erro));
      },
    });
  }

  selecionarEspectador(espectador: EspectadorResumoDto): void {
    this.espectador.set(espectador);
    this.dependentesSelecionados.set(new Set());
    this.resultados.set([]);
    this.buscaSemResultados.set(false);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
  }

  limparEspectador(): void {
    this.espectador.set(null);
    this.dependentesSelecionados.set(new Set());
    this.resultados.set([]);
    this.buscaSemResultados.set(false);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
  }

  toggleDependente(id: number): void {
    const atual = new Set(this.dependentesSelecionados());
    if (atual.has(id)) {
      atual.delete(id);
    } else {
      if (atual.size >= 4) {
        this.erro.set('Cada titular pode ter no máximo 4 dependentes');
        return;
      }
      atual.add(id);
    }

    this.dependentesSelecionados.set(atual);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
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
      `A reserva permite no máximo ${this.n()} assento(s). Remova um para trocar.`,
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
    if (!ok) {
      this.erro.set(
        'Selecione assentos livres, simples, não preferenciais, consecutivos e na mesma fileira/bloco.',
      );
      return;
    }

    this.erro.set(null);
    this.sugestaoMensagem.set(
      `Seleção: fileira ${selecionados[0].fileira}, assentos ${numeros[0]} a ${numeros[numeros.length - 1]}`,
    );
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

  abrirEspForm(cpfInicial?: string): void {
    this.espErro.set(null);
    if (cpfInicial) {
      this.novoCpf.set(cpfInicial.replace(/\D/g, '').slice(0, 11));
    }
    this.espFormAberto.set(true);
  }

  removerAssento(assentoId: string): void {
    const proximos = new Set(this.selecionados());
    if (!proximos.delete(assentoId)) {
      return;
    }
    this.onSelecaoChange(proximos);
  }

  abrirMenuContexto(contexto: ContextoAssentoMapa): void {
    if (!contexto.assento.assentoId || !this.evento()) {
      return;
    }
    if (!this.podeBloquear() && !this.podeDesbloquear()) {
      return;
    }
    const maxX = typeof window !== 'undefined' ? window.innerWidth - 230 : 800;
    const maxY = typeof window !== 'undefined' ? window.innerHeight - 120 : 600;
    this.menuContexto.set({
      assento: contexto.assento,
      x: Math.max(12, Math.min(contexto.clientX, maxX)),
      y: Math.max(12, Math.min(contexto.clientY, maxY)),
    });
  }

  fecharMenuContexto(): void {
    this.menuContexto.set(null);
  }

  iniciarBloqueioRapido(assento: AssentoMapaView): void {
    this.menuContexto.set(null);
    const evento = this.evento();
    if (
      !evento ||
      !assento.assentoId ||
      assento.situacao !== 'DISPONIVEL' ||
      !this.podeBloquear() ||
      !this.dialogService
    ) {
      return;
    }

    const identificacao = `${assento.layout.fila}${assento.layout.numero}`;
    const eventoResumo: EventoResumo = {
      id: evento.id,
      nome: evento.titulo,
      inicio: evento.inicio,
      fim: evento.fim,
      status: evento.status,
    };

    const data: BloqueioFormModalData = {
      mode: 'create',
      assentos: [{ id: assento.assentoId, identificacao }],
      eventos: [eventoResumo],
      eventoIdSelecionado: evento.id,
      travarEvento: true,
      travarGlobal: false,
      eventoSelecionado: eventoResumo,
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
          this.sugestaoAplicadaPara = null;
          void this.carregarMapa();
        }
      });
  }

  iniciarDesbloqueioRapido(assento: AssentoMapaView): void {
    this.menuContexto.set(null);
    const evento = this.evento();
    if (
      !evento ||
      !assento.bloqueioId ||
      !this.ehAssentoBloqueado(assento.situacao) ||
      !this.podeDesbloquear() ||
      !this.dialogService
    ) {
      return;
    }

    const identificacao = `${assento.layout.fila}${assento.layout.numero}`;
    this.assentosService
      .listarBloqueios({ ativo: true, page: 1, limit: 100 })
      .subscribe({
        next: (pagina) => {
          const bloqueio = pagina.items.find(
            (item) => item.id === assento.bloqueioId,
          );
          if (!bloqueio) {
            this.toast.info(
              'Bloqueio não encontrado — atualizando mapa da sessão.',
            );
            void this.carregarMapa();
            return;
          }

          if (bloqueio.abrangencia === 'TODOS') {
            this.toast.info(
              'Bloqueio físico global — gerencie em Estrutura do Teatro.',
            );
            return;
          }

          const data: DesbloqueioModalData = {
            bloqueio,
            identificacao,
            eventoNome: evento.titulo,
          };

          this.dialogService
            ?.open<boolean, DesbloqueioModalData>(DesbloqueioModalComponent, {
              data,
              width: '520px',
              panelClass: 'assentos-dialog',
            })
            .closed.subscribe((desbloqueou) => {
              if (desbloqueou) {
                this.sugestaoAplicadaPara = null;
                void this.carregarMapa();
              }
            });
        },
        error: (erro: unknown) => this.erro.set(this.mensagemErro(erro)),
      });
  }

  irParaIngressosDoEvento(): void {
    const evento = this.evento();
    if (!evento) {
      void this.router.navigate(['/ingressos']);
      return;
    }
    void this.router.navigate(['/ingressos'], {
      queryParams: { eventoId: evento.id, voltar: 'bilheteria' },
    });
  }

  irParaBloqueiosDoEvento(): void {
    const evento = this.evento();
    if (!evento) {
      return;
    }
    void this.router.navigate(['/eventos', evento.id, 'assentos']);
  }

  irParaProgramacaoEventos(): void {
    void this.router.navigate(['/eventos'], {
      queryParams: { voltar: 'bilheteria' },
    });
  }

  irParaAssentosProximoEvento(eventoId: string): void {
    void this.router.navigate(['/eventos', eventoId, 'assentos'], {
      queryParams: { voltar: 'bilheteria' },
    });
  }

  @HostListener('document:click')
  onDocumentoClick(): void {
    if (this.menuContexto()) {
      this.menuContexto.set(null);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentoKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.menuContexto()) {
        this.menuContexto.set(null);
        return;
      }
      if (this.espFormAberto()) {
        this.fecharEspForm();
        return;
      }
      if (this.depFormAberto()) {
        this.fecharDepForm();
      }
      return;
    }

    const alvo = event.target as HTMLElement | null;
    if (alvo && ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName)) {
      return;
    }

    if (event.altKey && !event.ctrlKey && !event.metaKey) {
      const tecla = event.key.toLowerCase();
      if (tecla === 's') {
        event.preventDefault();
        this.sugerirNovamente();
      } else if (tecla === 'b' && this.selecionados().size === 1) {
        const assentoId = this.selecionados().values().next().value;
        const assento = this.assentosView().find(
          (item) => item.assentoId === assentoId,
        );
        if (assento && assento.situacao === 'DISPONIVEL') {
          event.preventDefault();
          this.iniciarBloqueioRapido(assento);
        }
      }
    }
  }

  fecharEspForm(): void {
    this.espFormAberto.set(false);
    this.espErro.set(null);
  }

  onInput(event: Event, alvo: WritableSignal<string>): void {
    alvo.set((event.target as HTMLInputElement).value);
  }

  onCepInput(event: Event): void {
    const valor = (event.target as HTMLInputElement).value
      .replace(/\D/g, '')
      .slice(0, 8);
    this.novoCep.set(valor);
    if (valor.length === 8) {
      this.consultarCep();
    }
  }

  consultarCep(): void {
    const cep = this.novoCep().replace(/\D/g, '');
    if (cep.length !== 8) {
      return;
    }

    const consulta = ++this.consultaCepAtual;
    this.espConsultandoCep.set(true);
    this.cepService.consultar(cep).subscribe({
      next: (endereco) => {
        if (consulta !== this.consultaCepAtual) return;
        this.espConsultandoCep.set(false);
        if (endereco.endereco) this.novoEndereco.set(endereco.endereco);
        if (endereco.bairro) this.novoBairro.set(endereco.bairro);
      },
      error: () => {
        if (consulta !== this.consultaCepAtual) return;
        this.espConsultandoCep.set(false);
      },
    });
  }

  onSelectNecessidade(
    event: Event,
    alvo: WritableSignal<NecessidadeOperacional | ''>,
  ): void {
    alvo.set(
      (event.target as HTMLSelectElement).value as
        | NecessidadeOperacional
        | '',
    );
  }

  salvarEspectador(): void {
    const nome = this.novoNome().trim();
    const cpf = this.novoCpf().replace(/\D/g, '');
    const nascimento = this.novoNascimento();
    const telefone = this.novoTelefone().trim();
    const email = this.novoEmail().trim().toLowerCase();
    const cep = this.novoCep().replace(/\D/g, '');
    const endereco = this.novoEndereco().trim();
    const bairro = this.novoBairro().trim();

    if (
      !nome ||
      cpf.length !== 11 ||
      !nascimento ||
      !telefone ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      cep.length !== 8 ||
      !endereco ||
      !bairro
    ) {
      this.espErro.set(
        'Preencha nome, CPF (11 dígitos), nascimento, telefone, e-mail válido, CEP (8 dígitos), endereço e bairro.',
      );
      return;
    }

    const dto: CriarEspectadorRapidoDto = {
      nome,
      cpf,
      dataNascimento: nascimento,
      telefone,
      email,
      cep,
      endereco,
      bairro,
      sexo: null,
      necessidade: this.novoNecessidade() || null,
    };

    this.espSalvando.set(true);
    this.espErro.set(null);
    this.espectadoresService.criar(dto).subscribe({
      next: (espectador) => {
        this.espSalvando.set(false);
        this.selecionarEspectador(espectador);
        this.espFormAberto.set(false);
        this.toast.success('Espectador cadastrado com sucesso!');
      },
      error: (erro: unknown) => {
        this.espSalvando.set(false);
        this.espErro.set(this.mensagemErro(erro));
      },
    });
  }

  abrirDepForm(): void {
    if (!this.espectador()) return;
    this.depErro.set(null);
    this.depFormAberto.set(true);
  }

  fecharDepForm(): void {
    this.depFormAberto.set(false);
    this.depErro.set(null);
  }

  salvarDependente(): void {
    const titular = this.espectador();
    if (!titular) return;

    const nome = this.depNome().trim();
    const nascimento = this.depNascimento();
    const grau = this.depGrau().trim();
    if (!nome || !nascimento || !grau) {
      this.depErro.set('Preencha nome, data de nascimento e grau de parentesco.');
      return;
    }

    const dto: CriarDependenteRapidoDto = {
      nome,
      dataNascimento: nascimento,
      grauParentesco: grau,
      necessidade: this.depNecessidade() || null,
    };

    this.depSalvando.set(true);
    this.depErro.set(null);
    this.espectadoresService
      .adicionarDependente(titular.id, dto)
      .subscribe({
        next: (dependente) => {
          this.depSalvando.set(false);
          this.espectador.set({
            ...titular,
            dependentes: [...titular.dependentes, dependente],
          });
          const atual = new Set(this.dependentesSelecionados());
          atual.add(dependente.id);
          this.dependentesSelecionados.set(atual);
          this.depFormAberto.set(false);
          this.toast.success('Dependente adicionado!');
        },
        error: (erro: unknown) => {
          this.depSalvando.set(false);
          this.depErro.set(this.mensagemErro(erro));
        },
      });
  }

  confirmar(): void {
    const evento = this.evento();
    const espectador = this.espectador();
    if (!evento || !espectador || !this.podeConfirmar()) {
      return;
    }

    const dependentes = this.dependentesSelecionadosArray();
    const assentoIds = [...this.selecionados()];
    const assentos = assentoIds.map((assentoId, indice) => ({
      assentoId,
      dependenteId:
        indice === 0 ? null : dependentes[indice - 1]?.id ?? null,
    }));
    const dto: EmitirIngressoDto = {
      eventoId: evento.id,
      espectadorId: espectador.id,
      assentos,
    };

    this.confirmando.set(true);
    this.erro.set(null);
    this.ingressosService.emitir(dto).subscribe({
      next: (ingresso) => {
        this.confirmando.set(false);
        this.destaque.limpar();
        this.toast.success('Reserva cadastrada com sucesso!');
        void this.router.navigate(
          ['/ingressos', ingresso.id, 'comprovante'],
          { queryParams: { imprimir: 1 } },
        );
      },
      error: (erro: unknown) => {
        this.confirmando.set(false);
        this.erro.set(this.mensagemErro(erro));
        if (erro instanceof HttpErrorResponse && erro.status === 409) {
          this.selecionados.set(new Set());
          this.selecaoValida.set(false);
          void this.carregarMapa();
        }
      },
    });
  }

  cpfMascarado(cpf: string): string {
    return mascararCpfUltimos3(cpf);
  }

  necessidadeLabel(necessidade: NecessidadeOperacional | null): string {
    return necessidade ? NECESSIDADE_LABEL[necessidade] ?? necessidade : '—';
  }

  private mensagemErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      const body = erro.error as { message?: string } | null;
      return body?.message ?? 'Não foi possível concluir a operação';
    }
    if (erro instanceof Error) {
      return erro.message;
    }
    return 'Não foi possível concluir a operação';
  }
}
