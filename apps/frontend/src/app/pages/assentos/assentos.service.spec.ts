import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import type { AssentoDto } from '@repo/utils';
import { AssentosService } from './assentos.service';

describe('AssentosService', () => {
  let service: AssentosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AssentosService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AssentosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('lista assentos com filtros de evento e situação', () => {
    service
      .listar({
        eventoId: 'evento-1',
        situacao: 'OCUPADO',
        page: 2,
        limit: 50,
      })
      .subscribe();

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/assentos') &&
        request.params.get('eventoId') === 'evento-1' &&
        request.params.get('situacao') === 'OCUPADO' &&
        request.params.get('page') === '2' &&
        request.params.get('limit') === '50',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ items: [], total: 0, page: 2, limit: 50 });
  });

  it('consulta o layout fixo do teatro', () => {
    service.consultarLayout().subscribe();

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/assentos/layout') && request.method === 'GET',
    );
    req.flush([]);
  });

  it('consulta o mapa pelo evento', () => {
    service.consultarMapa('evento-1').subscribe();

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/eventos/evento-1/mapa') &&
        request.method === 'GET',
    );
    req.flush({ eventoId: 'evento-1', assentos: [] });
  });

  it('consulta o mapa do evento ativo usando seu ID', () => {
    service.consultarMapaDoEventoAtivo('evento-ativo').subscribe();

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/evento-ativo/mapa') &&
        request.params.get('eventoId') === 'evento-ativo' &&
        request.method === 'GET',
    );
    req.flush({ eventoId: 'evento-ativo', assentos: [] });
  });

  it('lista bloqueios ativos com paginação', () => {
    service
      .listarBloqueios({ ativo: true, page: 1, limit: 100 })
      .subscribe();

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/bloqueios') &&
        request.params.get('ativo') === 'true' &&
        request.params.get('page') === '1' &&
        request.params.get('limit') === '100',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ items: [], total: 0, page: 1, limit: 100 });
  });

  it('envia bloqueio e desbloqueio para as rotas corretas', () => {
    service
      .bloquear({
        assentoIds: ['assento-1'],
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
      })
      .subscribe();
    const criar = httpMock.expectOne((request) =>
      request.url.endsWith('/bloqueios') && request.method === 'POST',
    );
    expect(criar.request.body).toMatchObject({
      assentoIds: ['assento-1'],
      motivo: 'MANUTENCAO',
    });
    criar.flush([]);

    service.desbloquear({ bloqueioIds: ['bloqueio-1'] }).subscribe();
    const desbloquear = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/bloqueios/desbloqueio') &&
        request.method === 'POST',
    );
    expect(desbloquear.request.body).toEqual({
      bloqueioIds: ['bloqueio-1'],
    });
    desbloquear.flush([]);
  });

  it('carrega todas as páginas do catálogo respeitando o limite da API', () => {
    const assento = (id: string, numero: number): AssentoDto => ({
      id,
      fila: 'A',
      numero,
      identificacao: `A${numero}`,
      tipo: 'SIMPLES',
      preferencial: false,
      version: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      ultimoUsuarioId: null,
    });

    let resultado: AssentoDto[] | undefined;
    service.listarTodos().subscribe((items) => (resultado = items));

    const primeira = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/assentos') &&
        request.params.get('page') === '1' &&
        request.params.get('limit') === '100',
    );
    primeira.flush({
      items: [assento('a1', 1)],
      total: 101,
      page: 1,
      limit: 100,
    });

    const segunda = httpMock.expectOne(
      (request) =>
        request.url.endsWith('/assentos') &&
        request.params.get('page') === '2' &&
        request.params.get('limit') === '100',
    );
    segunda.flush({
      items: [assento('a2', 2)],
      total: 101,
      page: 2,
      limit: 100,
    });

    expect(resultado?.map((item) => item.id)).toEqual(['a1', 'a2']);
    httpMock.verify();
  });
});
