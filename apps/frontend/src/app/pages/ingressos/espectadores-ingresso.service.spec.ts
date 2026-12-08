import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { EspectadoresIngressoService } from './espectadores-ingresso.service';

describe('EspectadoresIngressoService', () => {
  let service: EspectadoresIngressoService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/ingressos/espectadores`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EspectadoresIngressoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('busca espectadores por termo no endpoint real', () => {
    service.buscar('Maria').subscribe((res) => {
      expect(res).toHaveLength(1);
    });

    const req = httpMock.expectOne(`${baseUrl}?termo=Maria`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, nome: 'Maria' }]);
  });

  it('busca espectador por id numérico', () => {
    service.buscarPorId(7).subscribe((res) => {
      expect(res.id).toBe(7);
    });

    const req = httpMock.expectOne(`${baseUrl}/7`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 7, nome: 'Maria' });
  });

  it('cria espectador rápido no endpoint real', () => {
    const payload = {
      nome: 'Maria',
      cpf: '52998224725',
      dataNascimento: '1990-05-10',
      telefone: '62999990000',
      email: 'maria@exemplo.com',
      cep: '75020010',
      endereco: 'Rua A',
      bairro: 'Centro',
      sexo: null,
      necessidade: null,
    };

    service.criar(payload).subscribe((res) => {
      expect(res.id).toBe(10);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ id: 10, nome: 'Maria' });
  });

  it('adiciona dependente ao espectador no endpoint real', () => {
    const payload = {
      nome: 'João',
      dataNascimento: '2016-01-10',
      grauParentesco: 'Filho',
      necessidade: null,
    };

    service.adicionarDependente(10, payload).subscribe((res) => {
      expect(res.id).toBe(20);
    });

    const req = httpMock.expectOne(`${baseUrl}/10/dependentes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ id: 20, nome: 'João' });
  });
});

