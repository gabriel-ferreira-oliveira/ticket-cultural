import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TV_DESTAQUE_RENOVACAO_MS } from '@repo/utils';
import { DestaqueTvService } from './destaque-tv.service';

describe('DestaqueTvService', () => {
  let service: DestaqueTvService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        DestaqueTvService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(DestaqueTvService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    service.descartar();
    httpMock.verify();
    vi.useRealTimers();
  });

  it('não envia DELETE quando nunca houve destaque ativo', () => {
    service.limpar();
    vi.advanceTimersByTime(300);

    httpMock.expectNone((request) => request.url.includes('/destaque'));
  });

  it('envia uma única atualização para a mesma seleção', () => {
    service.atualizar('evento-1', ['A1']);
    vi.advanceTimersByTime(200);

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ assentoIds: ['A1'] });
    req.flush(null);

    service.atualizar('evento-1', ['A1']);
    vi.advanceTimersByTime(300);

    httpMock.expectNone((request) => request.url.includes('/destaque'));
  });

  it('envia nova atualização quando a seleção muda', () => {
    service.atualizar('evento-1', ['A1']);
    vi.advanceTimersByTime(200);
    httpMock
      .expectOne((request) => request.url.endsWith('/eventos/evento-1/destaque'))
      .flush(null);

    service.atualizar('evento-1', ['A1', 'A2']);
    vi.advanceTimersByTime(200);

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(req.request.body).toEqual({ assentoIds: ['A1', 'A2'] });
    req.flush(null);
  });

  it('limpa apenas uma vez o destaque ativo', () => {
    service.atualizar('evento-1', ['A1']);
    vi.advanceTimersByTime(200);
    httpMock
      .expectOne((request) => request.url.endsWith('/eventos/evento-1/destaque'))
      .flush(null);

    service.limpar();
    const deleteReq = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);

    service.limpar();
    vi.advanceTimersByTime(300);
    httpMock.expectNone((request) => request.url.includes('/destaque'));
  });

  it('renova o destaque ativo periodicamente enquanto a seleção permanecer', () => {
    service.atualizar('evento-1', ['D6']);
    vi.advanceTimersByTime(200);

    const primeira = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(primeira.request.method).toBe('PUT');
    expect(primeira.request.body).toEqual({ assentoIds: ['D6'] });
    primeira.flush(null);

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS);
    const segunda = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(segunda.request.method).toBe('PUT');
    expect(segunda.request.body).toEqual({ assentoIds: ['D6'] });
    segunda.flush(null);

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS);
    const terceira = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(terceira.request.method).toBe('PUT');
    expect(terceira.request.body).toEqual({ assentoIds: ['D6'] });
    terceira.flush(null);
  });

  it('interrompe a renovação imediatamente ao limpar o destaque', () => {
    service.atualizar('evento-1', ['D6']);
    vi.advanceTimersByTime(200);
    httpMock
      .expectOne((request) => request.url.endsWith('/eventos/evento-1/destaque'))
      .flush(null);

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS - 100);
    service.limpar();

    const deleteReq = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS * 2);
    httpMock.expectNone((request) => request.url.includes('/destaque'));
  });

  it('continua renovando após falha transitória (500) e aceita novas seleções após conflito (409)', () => {
    service.atualizar('evento-1', ['D6']);
    vi.advanceTimersByTime(200);
    httpMock
      .expectOne((request) => request.url.endsWith('/eventos/evento-1/destaque'))
      .flush('erro', { status: 500, statusText: 'Internal Server Error' });

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS);
    const retry = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(retry.request.method).toBe('PUT');
    retry.flush(null);

    service.atualizar('evento-1', ['G18']);
    vi.advanceTimersByTime(200);
    httpMock
      .expectOne((request) => request.url.endsWith('/eventos/evento-1/destaque'))
      .flush('conflito', { status: 409, statusText: 'Conflict' });

    vi.advanceTimersByTime(TV_DESTAQUE_RENOVACAO_MS * 2);
    httpMock.expectNone((request) => request.url.includes('/destaque'));

    service.atualizar('evento-1', ['H32']);
    vi.advanceTimersByTime(200);
    const nova = httpMock.expectOne((request) =>
      request.url.endsWith('/eventos/evento-1/destaque'),
    );
    expect(nova.request.body).toEqual({ assentoIds: ['H32'] });
    nova.flush(null);
  });
});
