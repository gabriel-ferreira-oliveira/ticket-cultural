import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import type {
  ComprovanteIngressoDto,
  EmitirIngressoDto,
  IngressoDto,
} from '@repo/utils';
import { IngressosService } from './ingressos.service';

const ingresso: IngressoDto = {
  id: '1',
  eventoId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  eventoTitulo: 'Concerto de Inverno',
  eventoInicio: '2026-12-08T20:00:00.000Z',
  eventoFim: '2026-12-08T22:00:00.000Z',
  espectadorId: 1,
  titularNome: 'Maria Souza',
  titularCpf: '52998224725',
  titularCpfMascarado: '********725',
  numero: '2026-000001',
  status: 'VALIDO',
  viasImpressas: 1,
  emitidoEm: '2026-12-08T18:00:00.000Z',
  canceladoEm: null,
  motivoCancelamento: null,
  ingressoOrigemId: null,
  assentos: [],
  dependentes: [],
  assentosIdentificacao: [],
  dependentesNomes: [],
  version: 1,
  createdAt: '2026-12-08T18:00:00.000Z',
  updatedAt: '2026-12-08T18:00:00.000Z',
};

const comprovante: ComprovanteIngressoDto = {
  numero: '2026-000001',
  titularNome: 'Maria Souza',
  titularCpfMascarado: '********725',
  eventoTitulo: 'Concerto de Inverno',
  eventoInicio: '2026-12-08T20:00:00.000Z',
  assentos: [],
  dependentes: [],
  viasImpressas: 1,
  emitidoEm: '2026-12-08T18:00:00.000Z',
  substituiViaAnterior: false,
  status: 'VALIDO',
};

describe('IngressosService', () => {
  let service: IngressosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        IngressosService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(IngressosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('emite o ingresso via POST /ingressos', () => {
    const dto: EmitirIngressoDto = {
      eventoId: ingresso.eventoId,
      espectadorId: 1,
      assentos: [{ assentoId: 'assento-a1', dependenteId: null }],
    };

    let resultado: IngressoDto | undefined;
    service.emitir(dto).subscribe((res) => (resultado = res));

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/ingressos'),
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(ingresso);

    expect(resultado?.id).toBe('1');
  });

  it('reimprime via POST /ingressos/:id/reimprimir com motivo e versão', () => {
    service
      .reimprimir('1', { motivo: 'PERDA_DANO', version: 2 })
      .subscribe();

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/ingressos/1/reimprimir'),
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ motivo: 'PERDA_DANO', version: 2 });
    req.flush(comprovante);
  });

  it('cancela via POST /ingressos/:id/cancelar', () => {
    service
      .cancelar('1', { motivo: 'Desistência', version: 1 })
      .subscribe();

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/ingressos/1/cancelar'),
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      motivo: 'Desistência',
      version: 1,
    });
    req.flush({ ...ingresso, status: 'CANCELADO' });
  });

  it('troca os assentos via POST /ingressos/:id/trocar-assento', () => {
    const dto = {
      assentos: [{ assentoId: 'assento-a2', dependenteId: null }],
      version: 1,
    };

    service.trocar('1', dto).subscribe();

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/ingressos/1/trocar-assento'),
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(ingresso);
  });

  it('busca o comprovante via GET /ingressos/:id/comprovante', () => {
    let resultado: ComprovanteIngressoDto | undefined;
    service.comprovante('1').subscribe((res) => (resultado = res));

    const req = httpMock.expectOne((request) =>
      request.url.endsWith('/ingressos/1/comprovante'),
    );
    expect(req.request.method).toBe('GET');
    req.flush(comprovante);

    expect(resultado?.substituiViaAnterior).toBe(false);
    httpMock.verify();
  });
});
