import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { ComprovanteIngressoDto } from '@repo/utils';
import { IngressosService } from './ingressos.service';
import { ComprovantePageComponent } from './comprovante-page.component';

const comprovante: ComprovanteIngressoDto = {
  numero: '2026-000001',
  titularNome: 'Maria Souza',
  titularCpfMascarado: '********725',
  eventoTitulo: 'Concerto de Inverno',
  eventoInicio: '2026-12-08T20:00:00.000Z',
  assentos: [
    { identificacao: 'A1', dependenteNome: null },
    { identificacao: 'A2', dependenteNome: 'João Souza' },
  ],
  dependentes: ['João Souza'],
  viasImpressas: 2,
  emitidoEm: '2026-12-08T18:00:00.000Z',
  substituiViaAnterior: true,
  status: 'VALIDO',
};

describe('ComprovantePageComponent', () => {
  let ingressosServiceMock: {
    comprovante: ReturnType<typeof vi.fn>;
  };
  let routerMock: { navigate: ReturnType<typeof vi.fn> };
  let printSpy: ReturnType<typeof vi.spyOn>;

  const configurar = async (
    queryParams: Record<string, string> = {},
    resposta = of(comprovante),
  ): Promise<ComprovantePageComponent> => {
    ingressosServiceMock = {
      comprovante: vi.fn().mockReturnValue(resposta),
    };
    routerMock = { navigate: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [ComprovantePageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: IngressosService, useValue: ingressosServiceMock },
        { provide: Router, useValue: routerMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' }),
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ComprovantePageComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    printSpy = vi
      .spyOn(window, 'print')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    printSpy.mockRestore();
  });

  it('carrega e renderiza o comprovante de 80 mm', async () => {
    const component = await configurar();

    expect(ingressosServiceMock.comprovante).toHaveBeenCalledWith('1');
    expect(component.carregando()).toBe(false);
    expect(component.comprovante()?.numero).toBe('2026-000001');
  });

  it('exibe erro quando o comprovante não carrega', async () => {
    const component = await configurar(
      {},
      throwError(() => new Error('falha')),
    );

    expect(component.carregando()).toBe(false);
    expect(component.erro()).toBe('Não foi possível carregar o comprovante');
  });

  it('imprime ao abrir com ?imprimir=1', async () => {
    await configurar({ imprimir: '1' });

    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('imprime sob demanda e volta para a lista', async () => {
    const component = await configurar();

    component.imprimir();
    component.voltar();

    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/ingressos']);
  });
});
