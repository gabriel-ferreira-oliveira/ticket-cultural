import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EventoDto } from '@repo/utils';
import { environment } from '../../../environments/environment';
import { EventosService } from './eventos.service';

function evento(id: string, titulo: string, inicio: string): EventoDto {
  return {
    id,
    titulo,
    descricao: '',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 15,
    status: 'Não Iniciado',
    data_horario_inicio: inicio,
    data_horario_fim: inicio,
    version: 1,
    createdAt: inicio,
    updatedAt: inicio,
    deletedAt: null,
    ultimoUsuarioId: null,
  };
}

describe('EventosService (assentos)', () => {
  let service: EventosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        EventosService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(EventosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('mapeia o evento ativo e o próximo evento para o resumo da tela', () => {
    let resultado: unknown;
    service.listarFuturos().subscribe((eventos) => (resultado = eventos));

    const req = httpMock.expectOne(`${environment.apiUrl}/evento-ativo`);
    req.flush({
      eventoAtivo: {
        evento: evento('e1', 'Concerto', '2026-12-08T20:00:00.000Z'),
        encerraEm: '2026-12-08T20:15:00.000Z',
      },
      proximoEvento: {
        evento: evento('e2', 'Recital', '2026-12-09T20:00:00.000Z'),
        aberturaEm: '2026-12-08T20:00:00.000Z',
      },
    });

    expect(resultado).toEqual([
      { id: 'e1', nome: 'Concerto', inicio: '2026-12-08T20:00:00.000Z' },
      { id: 'e2', nome: 'Recital', inicio: '2026-12-09T20:00:00.000Z' },
    ]);
    httpMock.verify();
  });

  it('retorna lista vazia quando não há evento ativo nem próximo', () => {
    let resultado: unknown;
    service.listarFuturos().subscribe((eventos) => (resultado = eventos));

    httpMock
      .expectOne(`${environment.apiUrl}/evento-ativo`)
      .flush({ eventoAtivo: null, proximoEvento: null });

    expect(resultado).toEqual([]);
  });
});
