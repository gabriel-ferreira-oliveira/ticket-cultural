import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EventoResumoDto } from '@repo/utils';
import { environment } from '../../../environments/environment';
import { EventosDisponiveisService } from './eventos-disponiveis.service';

const evento: EventoResumoDto = {
  id: 'evento-1',
  titulo: 'Concerto',
  inicio: '2026-12-08T20:00:00.000Z',
  fim: '2026-12-08T22:00:00.000Z',
  antecedenciaEmissaoHoras: 24,
  toleranciaEmissaoMinutos: 15,
  status: 'NAO_INICIADO',
  janelaEmissaoAberta: true,
};

describe('EventosDisponiveisService', () => {
  let service: EventosDisponiveisService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        EventosDisponiveisService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(EventosDisponiveisService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('lista os eventos disponíveis para emissão', () => {
    let resultado: EventoResumoDto[] | undefined;
    service.listar().subscribe((eventos) => (resultado = eventos));

    const req = httpMock.expectOne(
      `${environment.apiUrl}/ingressos/eventos/disponiveis`,
    );
    expect(req.request.method).toBe('GET');
    req.flush([evento]);

    expect(resultado).toEqual([evento]);
    httpMock.verify();
  });

  it('busca um evento pelo id', () => {
    service.buscar('evento-1').subscribe();

    const req = httpMock.expectOne(
      `${environment.apiUrl}/ingressos/eventos/evento-1`,
    );
    expect(req.request.method).toBe('GET');
    req.flush(evento);
    httpMock.verify();
  });
});
