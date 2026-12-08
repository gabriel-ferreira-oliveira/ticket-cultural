import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, it } from 'vitest';
import { EventoAtivoService } from './evento-ativo.service';

describe('EventoAtivoService', () => {
  let service: EventoAtivoService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        EventoAtivoService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(EventoAtivoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('consulta o endpoint único do evento ativo', () => {
    service.consultar().subscribe();

    const request = httpMock.expectOne(
      (candidate) =>
        candidate.url.endsWith('/evento-ativo') &&
        candidate.method === 'GET',
    );
    request.flush({ eventoAtivo: null, proximoEvento: null });
  });
});
