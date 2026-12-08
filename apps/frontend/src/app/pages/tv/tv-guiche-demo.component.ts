import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { MapaPublicoTvDto } from '@repo/utils';
import { TvService } from '../../core/tv/tv.service';
import { descreverSelecao } from '../../core/tv/tv-playlist';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { ToastService } from '../../shared/components/ui/toast.service';

interface CasoDemo {
  id: string;
  rotulo: string;
  assentos: string[];
}

const CASOS: readonly CasoDemo[] = [
  { id: 'd6', rotulo: 'D6 · 1 assento', assentos: ['D6'] },
  { id: 'g18', rotulo: 'G18 · 1 assento', assentos: ['G18'] },
  { id: 'h32', rotulo: 'H32 · 1 assento', assentos: ['H32'] },
  {
    id: 'grupo',
    rotulo: 'G18–G20 · grupo de 3',
    assentos: ['G18', 'G19', 'G20'],
  },
];

@Component({
  selector: 'app-tv-guiche-demo',
  imports: [ButtonComponent],
  templateUrl: './tv-guiche-demo.component.html',
  styleUrl: './tv-guiche-demo.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvGuicheDemoComponent implements OnInit, OnDestroy {
  private readonly tv = inject(TvService);
  private readonly toast = inject(ToastService);
  private renovacao: ReturnType<typeof setInterval> | null = null;

  readonly casos = CASOS;
  readonly carregando = signal(true);
  readonly publicando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly snapshot = signal<MapaPublicoTvDto | null>(null);
  readonly destaqueAtivo = signal<readonly string[]>([]);
  readonly renovando = signal(false);

  readonly evento = computed(() => this.snapshot()?.evento ?? null);
  readonly descricaoAtual = computed(() =>
    descreverSelecao(this.destaqueAtivo()),
  );

  ngOnInit(): void {
    void this.carregar();
  }

  ngOnDestroy(): void {
    this.pararRenovacao();
    const evento = this.evento();
    if (evento && this.destaqueAtivo().length > 0) {
      this.tv.limparDestaque(evento.id).subscribe({
        error: () => undefined,
      });
    }
  }

  async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      this.snapshot.set(await firstValueFrom(this.tv.consultarSnapshot()));
    } catch {
      this.erro.set(
        'Não foi possível consultar a TV. Verifique se o backend está ativo e se há evento demo.',
      );
    } finally {
      this.carregando.set(false);
    }
  }

  async publicar(
    assentos: readonly string[],
    silencioso = false,
  ): Promise<void> {
    const evento = this.evento();
    if (!evento) return;
    if (!silencioso) {
      this.pararRenovacao();
      this.erro.set(null);
    }
    this.publicando.set(true);
    try {
      await firstValueFrom(this.tv.destacar(evento.id, [...assentos]));
      this.destaqueAtivo.set([...assentos]);
      if (!silencioso) {
        this.toast.success(
          `Destaque publicado: ${descreverSelecao(assentos)}`,
        );
        this.iniciarRenovacao();
      }
    } catch (erro) {
      this.pararRenovacao();
      const mensagem = this.mensagemDeErro(
        erro,
        'Não foi possível publicar o destaque',
      );
      this.erro.set(mensagem);
      if (!silencioso) {
        this.toast.error(mensagem);
      }
    } finally {
      this.publicando.set(false);
    }
  }

  async limpar(): Promise<void> {
    const evento = this.evento();
    if (!evento) return;
    this.pararRenovacao();
    this.publicando.set(true);
    this.erro.set(null);
    try {
      await firstValueFrom(this.tv.limparDestaque(evento.id));
      this.destaqueAtivo.set([]);
      this.toast.info('Destaque removido da TV.');
    } catch (erro) {
      this.erro.set(
        this.mensagemDeErro(erro, 'Não foi possível remover o destaque.'),
      );
    } finally {
      this.publicando.set(false);
    }
  }

  private iniciarRenovacao(): void {
    this.pararRenovacao();
    this.renovando.set(true);
    this.renovacao = setInterval(() => {
      if (this.publicando() || this.destaqueAtivo().length === 0) return;
      void this.publicar(this.destaqueAtivo(), true);
    }, 5000);
  }

  private pararRenovacao(): void {
    if (this.renovacao !== null) {
      clearInterval(this.renovacao);
      this.renovacao = null;
    }
    this.renovando.set(false);
  }

  private mensagemDeErro(erro: unknown, padrao: string): string {
    if (erro && typeof erro === 'object') {
      const corpo = erro as {
        error?: { message?: string };
        message?: string;
      };
      if (corpo.error?.message) return corpo.error.message;
      if (corpo.message) return corpo.message;
    }
    return padrao;
  }
}
