import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LayoutAssentoDto, MapaAssentoDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { AssentosService } from '../assentos/assentos.service';
import { EventoAtivoPageComponent } from './evento-ativo-page.component';
import { EventoAtivoService } from './evento-ativo.service';
import type { EventoAtivoResposta } from './evento-ativo.service';

const eventoAtivo: EventoAtivoResposta = {
  eventoAtivo: {
    evento: {
      id: 'evento-ativo',
      titulo: 'Concerto de hoje',
      descricao: 'Apresentação musical',
      antecedencia_emissao_hora: 2,
      tempo_tolerancia: 30,
      status: 'Em Andamento',
      data_horario_inicio: '2026-12-08T14:00:00.000Z',
      data_horario_fim: '2026-12-08T16:00:00.000Z',
      version: 1,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      deletedAt: null,
      ultimoUsuarioId: null,
    },
    encerraEm: '2026-12-08T14:30:00.000Z',
  },
  proximoEvento: null,
};

const layout: LayoutAssentoDto[] = [
  {
    fila: 'A',
    numero: 1,
    tipo: 'SIMPLES',
    preferencial: false,
    setor: 'CENTRAL',
    x: 100,
    y: 150,
    rotacao: 0,
    exibirNoMapa: true,
  },
];

const assentos: MapaAssentoDto[] = [
  {
    assentoId: 'assento-a1',
    fila: 'A',
    numero: 1,
    identificacao: 'A1',
    tipo: 'SIMPLES',
    preferencial: false,
    situacao: 'OCUPADO',
    bloqueioId: null,
  },
];

describe('EventoAtivoPageComponent', () => {
  let fixture: ComponentFixture<EventoAtivoPageComponent>;
  let eventoService: { consultar: ReturnType<typeof vi.fn> };
  let assentosService: {
    consultarMapaDoEventoAtivo: ReturnType<typeof vi.fn>;
    consultarLayout: ReturnType<typeof vi.fn>;
  };
  let grantedRoles: Set<string>;

  beforeEach(async () => {
    grantedRoles = new Set(['eventos:ver-ativo', 'eventos:read', 'assentos:read']);
    eventoService = { consultar: vi.fn().mockReturnValue(of(eventoAtivo)) };
    assentosService = {
      consultarMapaDoEventoAtivo: vi.fn().mockReturnValue(
        of({ eventoId: 'evento-ativo', assentos }),
      ),
      consultarLayout: vi.fn().mockReturnValue(of(layout)),
    };

    await TestBed.configureTestingModule({
      imports: [EventoAtivoPageComponent],
      providers: [
        { provide: EventoAtivoService, useValue: eventoService },
        { provide: AssentosService, useValue: assentosService },
        {
          provide: AuthService,
          useValue: { hasRole: (role: string) => grantedRoles.has(role) },
        },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EventoAtivoPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('exibe o evento ativo, horário de encerramento e ocupação em modo somente leitura', async () => {
    await fixture.componentInstance.carregar();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="evento-ativo-titulo"]')?.textContent)
      .toContain('Concerto de hoje');
    expect(host.querySelector('[data-testid="evento-ativo-encerra-em"]'))
      .not.toBeNull();
    expect(host.textContent).toContain('Ocupados');
    expect(host.textContent).toContain('1');
    expect(
      host.querySelector<HTMLButtonElement>(
        '[data-testid="evento-ativo-emissao-indisponivel"]',
      )?.disabled,
    ).toBe(true);
    expect(
      Array.from(host.querySelectorAll('button')).some((button) =>
        /criar|editar|excluir|cancelar|desabilitar/i.test(
          button.textContent ?? '',
        ),
      ),
    ).toBe(false);
    expect(assentosService.consultarMapaDoEventoAtivo).toHaveBeenCalledWith(
      'evento-ativo',
    );
  });

  it('exibe o fluxo alternativo quando não há ativo nem próximo evento', async () => {
    eventoService.consultar.mockReturnValue(
      of({ eventoAtivo: null, proximoEvento: null }),
    );
    fixture.componentInstance.carregar();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="evento-ativo-vazio"]')
        ?.textContent,
    ).toContain('Não há evento ativo para emissão de ingressos no momento.');
  });

  it('apresenta o próximo evento e mantém emissão indisponível até abrir a janela', async () => {
    eventoService.consultar.mockReturnValue(
      of({
        eventoAtivo: null,
        proximoEvento: {
          evento: eventoAtivo.eventoAtivo!.evento,
          aberturaEm: '2026-12-08T13:00:00.000Z',
        },
      }),
    );
    fixture.componentInstance.carregar();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Próximo evento previsto para hoje',
    );
    expect(fixture.nativeElement.textContent).toContain('08/12/2026');
    expect(
      fixture.nativeElement.querySelector(
        '[data-testid="evento-ativo-emissao-indisponivel"]',
      ),
    ).toBeNull();
  });

  it('mostra erro recuperável quando a consulta falha', async () => {
    eventoService.consultar.mockReturnValue(
      throwError(() => new Error('servidor indisponível')),
    );
    fixture.componentInstance.carregar();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Não foi possível consultar o evento ativo');
    expect(
      fixture.nativeElement.querySelector(
        '[data-testid="evento-ativo-tentar-novamente"]',
      ),
    ).not.toBeNull();
  });

  it('direciona para a bilheteria quando há vários eventos com emissão aberta', async () => {
    eventoService.consultar.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              statusCode: 409,
              error: 'EVENTOS_ATIVOS_SOBREPOSTOS',
              message:
                'Há mais de um evento com janela de emissão aberta. A operação precisa de revisão.',
            },
          }),
      ),
    );
    await fixture.componentInstance.carregar();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(
      host.querySelector('[data-testid="evento-ativo-eventos-sobrepostos"]')
        ?.textContent,
    ).toContain(
      'Há mais de um evento ativo para emissão de ingresso. Realize a emissão a partir da área de bilheteria',
    );

    const link = fixture.debugElement
      .query(By.css('[data-testid="evento-ativo-ir-para-bilheteria"]'))
      .injector.get(RouterLink);
    expect(link.urlTree?.toString()).toBe('/ingressos/emitir');
  });

  it('redireciona imediatamente para a bilheteria unificada quando possui permissão de emitir (mesmo com janela fechada)', async () => {
    grantedRoles.add('ingressos:emitir');
    eventoService.consultar.mockClear();
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await fixture.componentInstance.carregar();

    expect(navSpy).toHaveBeenCalledWith(['/ingressos/emitir'], {
      replaceUrl: true,
    });
    expect(eventoService.consultar).not.toHaveBeenCalled();
  });

  it('oferece atalhos para programação e assentos do próximo evento quando janela está fechada', async () => {
    eventoService.consultar.mockReturnValue(
      of({
        eventoAtivo: null,
        proximoEvento: {
          evento: eventoAtivo.eventoAtivo!.evento,
          aberturaEm: '2026-12-08T13:00:00.000Z',
        },
      }),
    );
    await fixture.componentInstance.carregar();
    fixture.detectChanges();

    const progLink = fixture.debugElement
      .query(By.css('[data-testid="evento-ativo-ver-programacao"]'))
      .injector.get(RouterLink);
    expect(progLink.urlTree?.toString()).toBe('/eventos?voltar=evento-do-dia');

    const assentosLink = fixture.debugElement
      .query(By.css('[data-testid="evento-ativo-assentos-proximo"]'))
      .injector.get(RouterLink);
    expect(assentosLink.urlTree?.toString()).toBe(
      '/eventos/evento-ativo/assentos?voltar=evento-do-dia',
    );
  });
});
