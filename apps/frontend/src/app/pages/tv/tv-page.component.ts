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
import type { AssentoTvDto } from '@repo/utils';
import { TvCanvasComponent } from './tv-canvas.component';
import { TicketCulturalLogoComponent } from '../../shared/components/brand/ticket-cultural-logo/ticket-cultural-logo.component';
import { TvService } from '../../core/tv/tv.service';
import {
  REFERENCIA_PLATEIA,
  type ReferenciaAssento,
} from '../assentos/assento-planta.referencia';
import {
  TV_VISTAS,
  construirQuadro,
  construirQuadroAngulos,
  type TvQuadro,
  type TvVista,
} from '../../core/tv/tv-projecao';
import {
  TV_DURACAO_TRANSICAO_MS,
  TV_FADE_MS,
  TV_INTERVALO_VISTA_MS,
  TV_ROTULOS,
  assinaturaSelecao,
  descreverSelecao,
  ladoDoAssento,
  playlistPara,
  proximaVista,
  vistaEhPerspectiva,
} from '../../core/tv/tv-playlist';

type VistaOrtografica = Exclude<TvVista, 'da_poltrona' | 'de_tras'>;

const CASOS_DEMO: readonly (readonly string[])[] = [
  [],
  ['D6'],
  ['G18'],
  ['H32'],
  ['G18', 'G19', 'G20'],
];

const INTERVALO_DEMO_MS = 20_000;

@Component({
  selector: 'app-tv-page',
  imports: [TvCanvasComponent, TicketCulturalLogoComponent],
  templateUrl: './tv-page.component.html',
  styleUrl: './tv-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvPageComponent implements OnInit, OnDestroy {
  readonly servico = inject(TvService);

  private readonly demoParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('demo')
      : null;
  private readonly demoIndice = signal(1);
  private readonly vistaAtual = signal<TvVista>('mapa_2d');
  private readonly angulosAnimacao = signal<{
    yaw: number;
    pitch: number;
  } | null>(null);
  private readonly opacidade = signal(1);

  private timerPlaylist: ReturnType<typeof setInterval> | null = null;
  private timerDemo: ReturnType<typeof setInterval> | null = null;
  private raf: number | null = null;
  private timeoutFade: ReturnType<typeof setTimeout> | null = null;
  private animando = false;
  private ultimaAssinatura = '';

  readonly demoHabilitado = computed(
    () =>
      this.demoParam === '1' ||
      (this.demoParam !== '0' &&
        this.servico.estado()?.evento?.demo === true),
  );

  readonly modoDemo = computed(
    () =>
      this.servico.estado()?.evento?.demo === true || this.demoParam === '1',
  );

  private readonly demoSelecao = computed<readonly string[]>(() =>
    this.demoHabilitado()
      ? (CASOS_DEMO[this.demoIndice()] ?? [])
      : [],
  );

  readonly selecaoAtual = computed<readonly string[]>(() => {
    const live = this.servico.estado()?.destaques.selecaoAtual ?? [];
    return live.length > 0 ? live : this.demoSelecao();
  });

  readonly selecionados = computed<ReadonlySet<string>>(() => {
    const live = this.servico.estado()?.destaques.assentos ?? [];
    return new Set(live.length > 0 ? live : this.demoSelecao());
  });

  private readonly assentosDisponiveis = computed<readonly AssentoTvDto[]>(
    () => {
      const doServidor = this.servico.estado()?.assentos;
      if (doServidor && doServidor.length > 0) return doServidor;
      return REFERENCIA_PLATEIA.map((assento) => ({
        identificacao: assento.id,
        fila: assento.fileira,
        numero: assento.numero,
        tipo: assento.cadeirante
          ? 'CADEIRANTE'
          : assento.span === 2
            ? 'DUPLO'
            : 'SIMPLES',
        disponivel: true,
      }));
    },
  );

  readonly playlist = computed(() => playlistPara(this.selecaoAtual()));

  readonly vistaEfetiva = computed<TvVista>(() =>
    this.playlist().includes(this.vistaAtual())
      ? this.vistaAtual()
      : 'mapa_2d',
  );

  private readonly assentoFoco = computed<ReferenciaAssento | undefined>(() => {
    const selecao = this.selecaoAtual();
    if (selecao.length !== 1) return undefined;
    return REFERENCIA_PLATEIA.find((assento) => assento.id === selecao[0]);
  });

  readonly quadro = computed<TvQuadro>(() => {
    const angulos = this.angulosAnimacao();
    const vista = this.vistaEfetiva();
    if (angulos && !vistaEhPerspectiva(vista)) {
      return construirQuadroAngulos(
        vista as VistaOrtografica,
        angulos.yaw,
        angulos.pitch,
        this.assentosDisponiveis(),
        this.selecionados(),
      );
    }
    return construirQuadro(
      vista,
      this.assentosDisponiveis(),
      this.selecionados(),
      this.assentoFoco(),
    );
  });

  readonly rotuloVista = computed(() => TV_ROTULOS[this.vistaEfetiva()]);

  readonly textoSelecao = computed(() =>
    descreverSelecao(this.selecaoAtual()),
  );

  readonly lado = computed(() => {
    const foco = this.assentoFoco();
    return foco ? ladoDoAssento(foco.y) : 'centro';
  });

  readonly seloVista = computed(() => {
    const vista = this.vistaEfetiva();
    const foco = this.assentoFoco();
    if (!vistaEhPerspectiva(vista) || !foco) return this.rotuloVista();
    const identificacao = `Fileira ${foco.fileira} · assento ${foco.numero}`;
    return vista === 'de_tras'
      ? `${this.rotuloVista()} · ${this.lado()} · ${identificacao}`
      : `${this.rotuloVista()} · ${identificacao}`;
  });

  readonly tituloEvento = computed(
    () => this.servico.estado()?.evento?.titulo ?? 'Teatro Municipal',
  );

  readonly dataEvento = computed(() => {
    const evento = this.servico.estado()?.evento;
    if (!evento) return '';
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(evento.inicio));
    } catch {
      return '';
    }
  });

  constructor() {
    effect(() => {
      const assinatura = assinaturaSelecao(this.selecaoAtual());
      if (assinatura === this.ultimaAssinatura) return;
      this.ultimaAssinatura = assinatura;
      this.cancelarAnimacao();
      this.vistaAtual.set('mapa_2d');
      this.opacidade.set(1);
      if (this.timerPlaylist !== null) {
        this.iniciarTimerPlaylist();
      }
    });
  }

  ngOnInit(): void {
    this.servico.conectar();
    this.iniciarTimerPlaylist();
    this.timerDemo = setInterval(
      () => this.avancarDemo(),
      INTERVALO_DEMO_MS,
    );
  }

  ngOnDestroy(): void {
    if (this.timerPlaylist) clearInterval(this.timerPlaylist);
    if (this.timerDemo) clearInterval(this.timerDemo);
    this.timerPlaylist = null;
    this.timerDemo = null;
    this.cancelarAnimacao();
    this.servico.desconectar();
  }

  protected opacidadeAtual(): number {
    return this.opacidade();
  }

  private avancarDemo(): void {
    if (!this.demoHabilitado()) return;
    const live = this.servico.estado()?.destaques.assentos ?? [];
    if (live.length > 0) return;
    this.demoIndice.update((indice) => (indice + 1) % CASOS_DEMO.length);
  }

  private avancarVista(): void {
    if (this.animando) return;
    const atual = this.vistaEfetiva();
    const proxima = proximaVista(this.playlist(), atual);
    if (proxima === atual) return;
    this.transicionar(proxima);
  }

  private iniciarTimerPlaylist(): void {
    if (this.timerPlaylist !== null) {
      clearInterval(this.timerPlaylist);
    }
    this.timerPlaylist = setInterval(
      () => this.avancarVista(),
      TV_INTERVALO_VISTA_MS,
    );
  }

  private transicionar(proxima: TvVista): void {
    this.cancelarAnimacao(false);
    this.animando = true;

    if (this.reduzirMovimento) {
      this.vistaAtual.set(proxima);
      this.angulosAnimacao.set(null);
      this.opacidade.set(1);
      this.animando = false;
      return;
    }

    if (
      vistaEhPerspectiva(this.vistaEfetiva()) ||
      vistaEhPerspectiva(proxima)
    ) {
      this.opacidade.set(0);
      this.timeoutFade = setTimeout(() => {
        this.vistaAtual.set(proxima);
        this.angulosAnimacao.set(null);
        requestAnimationFrame(() => {
          this.opacidade.set(1);
          this.animando = false;
        });
      }, TV_FADE_MS);
      return;
    }

    const inicio = TV_VISTAS[this.vistaEfetiva() as VistaOrtografica];
    const fim = TV_VISTAS[proxima as VistaOrtografica];
    const deltaYaw = diferencaYaw(inicio.yaw, fim.yaw);
    const inicioEm = performance.now();
    const passo = (agora: number): void => {
      const t = Math.min(1, (agora - inicioEm) / TV_DURACAO_TRANSICAO_MS);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      this.angulosAnimacao.set({
        yaw: inicio.yaw + deltaYaw * e,
        pitch: inicio.pitch + (fim.pitch - inicio.pitch) * e,
      });
      if (t < 1) {
        this.raf = requestAnimationFrame(passo);
      } else {
        this.vistaAtual.set(proxima);
        this.angulosAnimacao.set(null);
        this.animando = false;
        this.raf = null;
      }
    };
    this.raf = requestAnimationFrame(passo);
  }

  private cancelarAnimacao(resetAngulos = true): void {
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    if (this.timeoutFade !== null) {
      clearTimeout(this.timeoutFade);
      this.timeoutFade = null;
    }
    if (resetAngulos) {
      this.angulosAnimacao.set(null);
    }
    this.animando = false;
  }

  private get reduzirMovimento(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}

function diferencaYaw(de: number, para: number): number {
  let diferenca = para - de;
  while (diferenca > 180) diferenca -= 360;
  while (diferenca < -180) diferenca += 360;
  return diferenca;
}
