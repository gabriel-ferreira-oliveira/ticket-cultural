import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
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
});
