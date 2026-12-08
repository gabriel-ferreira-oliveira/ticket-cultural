import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { OrganizadoresService } from './organizadores.service';

describe('OrganizadoresService', () => {
  let service: OrganizadoresService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [OrganizadoresService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(OrganizadoresService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lista organizadores ativos pelo endpoint paginado de CRUD', () => {
    service.findAll({ page: 1, limit: 10 }).subscribe();

    const ativosRequest = httpMock.expectOne(
      (request) =>
        request.url === `${environment.apiUrl}/organizadores` &&
        request.params.get('ativo__eq') === 'true',
    );
    expect(ativosRequest.request.params.has('status')).toBe(false);
    ativosRequest.flush({ items: [], total: 0, page: 1, limit: 10 });
  });

  it('busca desabilitados no endpoint específico e adapta a lista para a tabela', () => {
    service.mode.set('desabilitados');
    let result: unknown;
    service.findAll({ page: 2, limit: 1 }).subscribe((response) => {
      result = response;
    });

    const desabilitadosRequest = httpMock.expectOne(
      `${environment.apiUrl}/organizadores/opcoes/desativados`,
    );
    desabilitadosRequest.flush([
      { id: '1', nome: 'Alpha', ativo: false },
      { id: '2', nome: 'Bravo', ativo: false },
    ]);

    expect(result).toEqual({
      items: [{ id: '2', nome: 'Bravo', ativo: false }],
      total: 2,
      page: 2,
      limit: 1,
    });
  });
});
