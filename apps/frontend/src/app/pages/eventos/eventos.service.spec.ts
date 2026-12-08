import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../environments/environment';
import { EventosService } from './eventos.service';

describe('EventosService', () => {
  let service: EventosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [EventosService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EventosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should serialize paginated title and description filters to the events collection', () => {
    service
      .findAll({
        page: 2,
        limit: 25,
        filters: [
          { field: 'titulo', operator: 'like', value: 'orquestra' },
          { field: 'descricao', operator: 'like', value: 'beethoven' },
        ],
      })
      .subscribe();

    const request = httpMock.expectOne(
      (candidate) =>
        candidate.url === `${environment.apiUrl}/eventos` &&
        candidate.params.get('page') === '2' &&
        candidate.params.get('limit') === '25' &&
        candidate.params.get('titulo__like') === 'orquestra' &&
        candidate.params.get('descricao__like') === 'beethoven',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], total: 0, page: 2, limit: 25 });
  });

  it('should use the standard read, create, update and versioned soft-delete endpoints', () => {
    service.findOne('event-1').subscribe();
    const readRequest = httpMock.expectOne(
      `${environment.apiUrl}/eventos/event-1`,
    );
    expect(readRequest.request.method).toBe('GET');
    readRequest.flush({ id: 'event-1' });

    const createPayload = {
      titulo: 'Concerto',
      descricao: 'Orquestra ao vivo',
      antecedencia_emissao_hora: 24,
      tempo_tolerancia: 15,
      data_horario_inicio: '2026-12-10T18:30:00.000Z',
      data_horario_fim: '2026-12-10T20:30:00.000Z',
    };
    service.create(createPayload).subscribe();
    const createRequest = httpMock.expectOne(`${environment.apiUrl}/eventos`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(createPayload);
    createRequest.flush({ id: 'event-1', ...createPayload });

    const updatePayload = { titulo: 'Concerto atualizado', version: 3 };
    service.update('event-1', updatePayload).subscribe();
    const updateRequest = httpMock.expectOne(
      `${environment.apiUrl}/eventos/event-1`,
    );
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual(updatePayload);
    updateRequest.flush({ id: 'event-1', ...updatePayload });

    service.remove('event-1', 4).subscribe();
    const deleteRequest = httpMock.expectOne(
      (candidate) =>
        candidate.url === `${environment.apiUrl}/eventos/event-1` &&
        candidate.params.get('version') === '4',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
