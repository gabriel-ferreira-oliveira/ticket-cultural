import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AssentosService } from '../assentos/assentos.service';
import type {
  LayoutAssentoDto,
  MapaAssentoDto,
  MapaDoEventoDto,
} from '@repo/utils';
import { AssentoMapaComponent } from '../assentos/assento-mapa.component';
import type { AssentoMapaView } from '../assentos/assento-mapa.component';
import { AuthService } from '../../core/auth/auth.service';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import {
  CardComponent,
  CardContentComponent,
  CardHeaderComponent,
  CardTitleComponent,
} from '../../shared/components/ui/card.component';
import { EventoAtivoService } from './evento-ativo.service';
import type { EventoAtivoResposta } from './evento-ativo.service';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-evento-ativo-page',
  standalone: true,
  imports: [
    AssentoMapaComponent,
    ButtonComponent,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardTitleComponent,
    DatePipe,
    RouterLink
],
  templateUrl: './evento-ativo-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventoAtivoPageComponent implements OnInit {
  private readonly eventoAtivoService = inject(EventoAtivoService);
  private readonly assentosService = inject(AssentosService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  podeEmitir(): boolean {
    return this.authService.hasRole('ingressos:emitir');
  }

  podeVerEventos(): boolean {
    return this.authService.hasRole('eventos:read');
  }

  podeGerenciarAssentos(): boolean {
    return this.authService.hasRole('assentos:read');
  }

  readonly resposta = signal<EventoAtivoResposta | null>(null);
  readonly carregando = signal(true);
  readonly erroConsulta = signal(false);
  readonly eventosSobrepostos = signal(false);
  readonly mapa = signal<MapaDoEventoDto | null>(null);
  readonly layout = signal<LayoutAssentoDto[]>([]);
  readonly carregandoMapa = signal(false);
  readonly erroMapa = signal(false);

  readonly assentosMapa = computed<AssentoMapaView[]>(() => {
    const mapaPorChave = new Map(
      (this.mapa()?.assentos ?? []).map((assento) => [
        `${assento.fila}:${assento.numero}`,
        assento,
      ]),
    );

    return this.layout()
      .filter((assento) => assento.exibirNoMapa)
      .map((layout) => {
        const mapaAssento = mapaPorChave.get(`${layout.fila}:${layout.numero}`);
        if (!mapaAssento) {
          throw new Error(
            `O mapa do evento não contém o assento ${layout.fila}${layout.numero}`,
          );
        }
        return this.mapearAssento(layout, mapaAssento);
      });
  });

  readonly totalAssentos = computed(() => this.assentosMapa().length);
  readonly totalOcupados = computed(
    () =>
      this.assentosMapa().filter((assento) => assento.situacao === 'OCUPADO')
        .length,
  );
  readonly totalDisponiveis = computed(
    () =>
      this.assentosMapa().filter((assento) => assento.situacao === 'DISPONIVEL')
        .length,
  );

  ngOnInit(): void {
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erroConsulta.set(false);
    this.eventosSobrepostos.set(false);
    this.resposta.set(null);
    this.mapa.set(null);
    this.erroMapa.set(false);

    try {
      const resposta = await firstValueFrom(
        this.eventoAtivoService.consultar(),
      );
      this.resposta.set(resposta);

      const eventoId = resposta.eventoAtivo?.evento.id;
      if (eventoId) {
        if (this.podeEmitir()) {
          void this.router.navigate(['/ingressos/emitir'], {
            queryParams: { eventoId },
            replaceUrl: true,
          });
          return;
        }
        await this.carregarMapa(eventoId);
      }
    } catch (erro: unknown) {
      if (this.ehConflitoEventosSobrepostos(erro)) {
        this.eventosSobrepostos.set(true);
      } else {
        this.erroConsulta.set(true);
      }
    } finally {
      this.carregando.set(false);
    }
  }

  async carregarMapa(eventoId: string): Promise<void> {
    this.carregandoMapa.set(true);
    this.erroMapa.set(false);

    try {
      const [mapa, layout] = await Promise.all([
        firstValueFrom(
          this.assentosService.consultarMapaDoEventoAtivo(eventoId),
        ),
        firstValueFrom(this.assentosService.consultarLayout()),
      ]);
      if (mapa.eventoId !== eventoId) {
        throw new Error('A resposta do mapa não corresponde ao evento ativo.');
      }
      this.validarCorrespondenciaMapa(layout, mapa.assentos);
      this.layout.set(layout);
      this.mapa.set(mapa);
    } catch {
      this.mapa.set(null);
      this.erroMapa.set(true);
    } finally {
      this.carregandoMapa.set(false);
    }
  }

  private validarCorrespondenciaMapa(
    layout: LayoutAssentoDto[],
    assentos: MapaAssentoDto[],
  ): void {
    const chavesMapa = new Set(
      assentos.map((assento) => `${assento.fila}:${assento.numero}`),
    );
    const semCorrespondencia = layout.find(
      (assento) =>
        assento.exibirNoMapa &&
        !chavesMapa.has(`${assento.fila}:${assento.numero}`),
    );

    if (semCorrespondencia) {
      throw new Error(
        `O mapa do evento não contém o assento ${semCorrespondencia.fila}${semCorrespondencia.numero}`,
      );
    }
  }

  private ehConflitoEventosSobrepostos(erro: unknown): boolean {
    if (!(erro instanceof HttpErrorResponse) || erro.status !== 409) {
      return false;
    }

    const resposta: unknown = erro.error;
    return (
      typeof resposta === 'object' &&
      resposta !== null &&
      'error' in resposta &&
      resposta.error === 'EVENTOS_ATIVOS_SOBREPOSTOS'
    );
  }

  private mapearAssento(
    layout: LayoutAssentoDto,
    assento: MapaAssentoDto,
  ): AssentoMapaView {
    return {
      layout,
      assentoId: assento.assentoId,
      situacao: assento.situacao,
      bloqueioId: assento.bloqueioId ?? null,
    };
  }
}
