import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MapaPublicoTvDto } from '@repo/utils';
import { environment } from '../../../environments/environment';
import {
  TV_EVENT_SOURCE_FACTORY,
  TvService,
  type TvEventSourceFactory,
} from './tv.service';

class FakeEventSource {
  onopen: ((evento: Event) => void) | null = null;
  onerror: ((evento: Event) => void) | null = null;
  readonly listeners = new Map<string, ((evento: Event) => void)[]>();
  fechado = false;

  addEventListener(tipo: string, listener: (evento: Event) => void): void {
    const atuais = this.listeners.get(tipo) ?? [];
    atuais.push(listener);
    this.listeners.set(tipo, atuais);
  }

  close(): void {
    this.fechado = true;
  }

  emitir(tipo: string, dados: unknown): void {
    const evento = {
      data: JSON.stringify(dados),
    } as MessageEvent<string>;
    for (const listener of this.listeners.get(tipo) ?? []) {
      listener(evento);
    }
  }

  abrir(): void {
    this.onopen?.(new Event('open'));
  }

  falhar(): void {
    this.onerror?.(new Event('error'));
  }
}

const snapshot: MapaPublicoTvDto = {
  evento: {
    id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    titulo: 'Concerto de Inverno',
    descricao: null,
    inicio: '2026-12-07T20:00:00.000Z',
    fim: '2026-12-07T22:00:00.000Z',
    sala: 'Teatro Municipal',
    demo: true,
  },
  assentos: [
    {
      identificacao: 'D6',
      fila: 'D',
      numero: 6,
      tipo: 'SIMPLES',
      disponivel: true,
    },
  ],
  destaques: {
    assentos: [],
    selecaoAtual: [],
    atualizadoEm: '2026-12-07T12:00:00.000Z',
  },
  atualizadoEm: '2026-12-07T12:00:00.000Z',
};

describe('TvService', () => {
  let service: TvService;
  let http: HttpTestingController;
  let fake: FakeEventSource;

  beforeEach(() => {
    fake = new FakeEventSource();
    const factory: TvEventSourceFactory = () =>
      fake as unknown as EventSource;

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: TV_EVENT_SOURCE_FACTORY, useValue: factory },
      ],
    });

    service = TestBed.inject(TvService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    service.desconectar();
  });

  it('recebe o snapshot e o destaque pelo SSE', () => {
    service.conectar();
    fake.abrir();
    expect(service.conectado()).toBe(true);

    fake.emitir('snapshot', snapshot);
    expect(service.estado()?.evento?.titulo).toBe('Concerto de Inverno');

    fake.emitir('destaque', {
      eventoId: snapshot.evento?.id,
      assentos: ['D6'],
      selecaoAtual: ['D6'],
      atualizadoEm: '2026-12-07T12:01:00.000Z',
    });
    expect(service.estado()?.destaques.assentos).toEqual(['D6']);
    expect(service.estado()?.destaques.selecaoAtual).toEqual(['D6']);
  });

  it('substitui o estado no evento mapa', () => {
    service.conectar();
    fake.emitir('snapshot', snapshot);
    fake.emitir('mapa', {
      ...snapshot,
      assentos: [
        {
          identificacao: 'D6',
          fila: 'D',
          numero: 6,
          tipo: 'SIMPLES',
          disponivel: false,
        },
      ],
    });
    expect(service.estado()?.assentos[0].disponivel).toBe(false);
  });

  it('marca reconectando no erro e fecha ao desconectar', () => {
    service.conectar();
    fake.falhar();
    expect(service.conectado()).toBe(false);
    expect(service.erro()).toBe('Reconectando…');
    service.desconectar();
    expect(fake.fechado).toBe(true);
  });

  it('consulta o snapshot público por HTTP', () => {
    service.consultarSnapshot().subscribe((dados) => {
      expect(dados.evento?.id).toBe(snapshot.evento?.id);
    });
    const req = http.expectOne(`${environment.apiUrl}/publico/tv`);
    expect(req.request.method).toBe('GET');
    req.flush(snapshot);
  });

  it('publica e limpa o destaque por HTTP', () => {
    service.destacar(snapshot.evento!.id, ['D6']).subscribe();
    const put = http.expectOne(
      `${environment.apiUrl}/eventos/${snapshot.evento!.id}/destaque`,
    );
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ assentoIds: ['D6'] });
    put.flush(null);

    service.limparDestaque(snapshot.evento!.id).subscribe();
    const del = http.expectOne(
      `${environment.apiUrl}/eventos/${snapshot.evento!.id}/destaque`,
    );
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });
});
