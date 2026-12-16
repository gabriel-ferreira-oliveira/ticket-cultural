import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { EventosService, formatarEtiquetaEvento } from './eventos.service';

describe('EventosService (assentos)', () => {
  let service: EventosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [EventosService, provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(EventosService);
    http = TestBed.inject(HttpTestingController);
  });

  it('carrega todas as páginas, ordena os eventos e exclui os já encerrados', () => {
    const inicio = new Date(Date.now() + 86_400_000).toISOString();
    const depois = new Date(Date.now() + 172_800_000).toISOString();
    const passado = new Date(Date.now() - 86_400_000).toISOString();
    let resultado: unknown;
    service.listarFuturos().subscribe((eventos) => (resultado = eventos));
    const primeira = http.expectOne((req) => req.url === `${environment.apiUrl}/eventos` && req.params.get('page') === '1');
    primeira.flush({ items: [{ id: '2', titulo: 'Segundo', data_horario_inicio: depois, data_horario_fim: depois, status: 'Não Iniciado' }], page: 1, limit: 1, total: 2 });
    const segunda = http.expectOne((req) => req.url === `${environment.apiUrl}/eventos` && req.params.get('page') === '2');
    segunda.flush({ items: [{ id: '1', titulo: 'Primeiro', data_horario_inicio: inicio, data_horario_fim: inicio, status: 'Não Iniciado' }, { id: '3', titulo: 'Encerrado', data_horario_inicio: passado, data_horario_fim: passado, status: 'Concluído' }], page: 2, limit: 1, total: 2 });
    expect(resultado).toEqual([
      { id: '1', nome: 'Primeiro', inicio, fim: inicio, status: 'Não Iniciado' },
      { id: '2', nome: 'Segundo', inicio: depois, fim: depois, status: 'Não Iniciado' },
    ]);
    http.verify();
  });

  it('busca evento por id e formata etiqueta inequívoca com data e organizador', () => {
    let evento: unknown;
    service.buscarPorId('ev-1').subscribe((res) => (evento = res));

    const req = http.expectOne(`${environment.apiUrl}/eventos/ev-1`);
    req.flush({
      id: 'ev-1',
      titulo: 'Quarta Cultural',
      data_horario_inicio: '2026-12-29T19:00:00',
      data_horario_fim: '2026-12-29T21:00:00',
      status: 'Agendado',
      organizador: { id: 'org-1', nome: 'Casa de Cultura', sigla: 'CDC' },
    });

    expect(evento).toEqual({
      id: 'ev-1',
      nome: 'Quarta Cultural',
      inicio: '2026-12-29T19:00:00',
      fim: '2026-12-29T21:00:00',
      status: 'Agendado',
      organizadorSigla: 'CDC',
      organizadorNome: 'Casa de Cultura',
    });
    expect(
      formatarEtiquetaEvento({
        id: 'ev-1',
        nome: 'Quarta Cultural',
        inicio: '2026-12-29T19:00:00',
        organizadorSigla: 'CDC',
      }),
    ).toBe('29/12 · 19:00 — Quarta Cultural · CDC');
    http.verify();
  });
});
