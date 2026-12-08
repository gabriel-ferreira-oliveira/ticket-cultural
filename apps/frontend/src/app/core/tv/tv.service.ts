import {
  Injectable,
  InjectionToken,
  inject,
  signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { MapaPublicoTvDto } from '@repo/utils';
import { environment } from '../../../environments/environment';

export type TvEventSourceFactory = (url: string) => EventSource;

export const TV_EVENT_SOURCE_FACTORY = new InjectionToken<TvEventSourceFactory>(
  'TV_EVENT_SOURCE_FACTORY',
  {
    providedIn: 'root',
    factory: () => (url: string) => new EventSource(url),
  },
);

export interface DestaquePublicado {
  eventoId: string;
  assentos: string[];
  selecaoAtual: string[];
  atualizadoEm: string;
}

@Injectable({ providedIn: 'root' })
export class TvService {
  private readonly factory = inject(TV_EVENT_SOURCE_FACTORY);
  private readonly http = inject(HttpClient);
  private source: EventSource | null = null;

  readonly estado = signal<MapaPublicoTvDto | null>(null);
  readonly conectado = signal(false);
  readonly erro = signal<string | null>(null);

  conectar(url = `${environment.apiUrl}/publico/tv/stream`): void {
    this.desconectar();
    const source = this.factory(url);
    this.source = source;

    source.onopen = () => {
      this.conectado.set(true);
      this.erro.set(null);
    };
    source.onerror = () => {
      this.conectado.set(false);
      this.erro.set('Reconectando…');
    };

    source.addEventListener('snapshot', (evento) => {
      this.receberSnapshot(evento);
    });
    source.addEventListener('mapa', (evento) => {
      this.receberSnapshot(evento);
    });
    source.addEventListener('destaque', (evento) => {
      this.receberDestaque(evento);
    });
    source.addEventListener('ping', () => {
      this.conectado.set(true);
    });
  }

  desconectar(): void {
    if (this.source) {
      this.source.close();
      this.source = null;
    }
    this.conectado.set(false);
  }

  consultarSnapshot(): Observable<MapaPublicoTvDto> {
    return this.http.get<MapaPublicoTvDto>(
      `${environment.apiUrl}/publico/tv`,
    );
  }

  destacar(eventoId: string, assentoIds: string[]): Observable<void> {
    return this.http.put<void>(
      `${environment.apiUrl}/eventos/${eventoId}/destaque`,
      { assentoIds },
    );
  }

  limparDestaque(eventoId: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}/eventos/${eventoId}/destaque`,
    );
  }

  private receberSnapshot(evento: Event): void {
    const dados = this.parse<MapaPublicoTvDto>(evento);
    if (dados) {
      this.estado.set(dados);
      this.conectado.set(true);
      this.erro.set(null);
    }
  }

  private receberDestaque(evento: Event): void {
    const dados = this.parse<DestaquePublicado>(evento);
    const atual = this.estado();
    if (!dados || !atual) return;
    this.estado.set({
      ...atual,
      destaques: {
        assentos: dados.assentos,
        selecaoAtual: dados.selecaoAtual,
        atualizadoEm: dados.atualizadoEm,
      },
      atualizadoEm: dados.atualizadoEm,
    });
  }

  private parse<T>(evento: Event): T | null {
    const mensagem = evento as MessageEvent<string>;
    try {
      return JSON.parse(mensagem.data) as T;
    } catch {
      return null;
    }
  }
}
