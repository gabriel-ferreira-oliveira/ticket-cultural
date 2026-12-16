import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, RouterLink } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { SIDEBAR_MENU_ITEMS } from '../../core/components/sidebar/sidebar-menu.config';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { EventoDto } from '@repo/utils';
import { routes } from '../../app.routes';
import { EventosPageComponent } from './eventos-page.component';
import { EventosService } from './eventos.service';

describe('EventosPageComponent', () => {
  const evento: EventoDto = {
    id: 'event-1',
    id_organizador: 'org-uuid-1',
    organizador: {
      id: 'org-uuid-1',
      nome: 'Secretaria de Estado da Cultura',
      sigla: 'SECULT',
    },
    titulo: 'Concerto',
    descricao: 'Orquestra ao vivo',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 15,
    status: 'Agendado',
    data_horario_inicio: '2026-12-10T18:30:00.000Z',
    data_horario_fim: '2026-12-10T20:30:00.000Z',
    version: 2,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    deletedAt: null,
    ultimoUsuarioId: null,
  };
  const eventServiceMock = {
    getMeta: vi.fn().mockReturnValue(
      of({
        resource: 'eventos',
        filters: {
          resource: 'eventos',
          fields: [
            {
              field: 'titulo',
              label: 'Título',
              type: 'string',
              controlType: 'text',
              operators: ['eq', 'like'],
              defaultOperator: 'like',
              quickFilter: true,
            },
            {
              field: 'descricao',
              label: 'Descrição',
              type: 'string',
              controlType: 'text',
              operators: ['eq', 'like'],
              defaultOperator: 'like',
              quickFilter: true,
            },
          ],
        },
        createForm: { mode: 'create', fields: [] },
        updateForm: { mode: 'update', fields: [] },
      }),
    ),
    findAll: vi.fn().mockReturnValue(
      of({ items: [evento], total: 1, page: 1, limit: 10 }),
    ),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  let fixture: ComponentFixture<EventosPageComponent>;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    queryParams$ = new BehaviorSubject(convertToParamMap({}));
    eventServiceMock.findAll.mockReturnValue(
      of({ items: [evento], total: 1, page: 1, limit: 10 }),
    );
    await TestBed.configureTestingModule({
      imports: [EventosPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams$.asObservable() },
        },
        { provide: EventosService, useValue: eventServiceMock },
        { provide: AuthService, useValue: { hasRole: () => true } },
        { provide: UiDialogService, useValue: { open: vi.fn(), confirm: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        {
          provide: FormErrorHandlerService,
          useValue: { handleNonFormError: vi.fn() },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EventosPageComponent);
    fixture.detectChanges();
  });

  it('should render metadata-driven title/description filters and event columns', () => {
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent).toContain('Gerenciamento de Eventos');
    expect(host.querySelector('[data-testid="quick-filter-titulo"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="quick-filter-descricao"]')).not.toBeNull();
    expect(host.textContent).toContain('Concerto');
    expect(host.textContent).toContain('SECULT');
    expect(host.textContent).toContain('Secretaria de Estado da Cultura');
    expect(host.textContent).not.toContain('org-uuid-1');
    expect(host.querySelector('[data-testid="evento-card"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="quick-filter-organizadorId"]')).toBeNull();
    expect(host.querySelector('[data-testid="quick-filter-categoriaId"]')).toBeNull();
  });

  it('should register the authenticated events route with the events read role', () => {
    const route = routes.find((candidate) => candidate.path === 'eventos');

    expect(route?.canActivate).toHaveLength(2);
    expect(route?.canActivate?.[1]).toBeTypeOf('function');
    expect(route?.loadComponent).toBeTypeOf('function');
  });

  const allMenuItems = SIDEBAR_MENU_ITEMS.flatMap((item) => [
    item,
    ...(item.children ?? []),
  ]);

  it('should register event-day access for the operational permission', () => {
    const route = routes.find((candidate) => candidate.path === 'evento-do-dia');
    const menuItem = allMenuItems.find((item) => item.id === 'evento-ativo');

    expect(route?.canActivate).toHaveLength(2);
    expect(route?.canActivate?.[1]).toBeTypeOf('function');
    expect(route?.loadComponent).toBeTypeOf('function');
    expect(menuItem).toMatchObject({
      route: '/evento-do-dia',
      roles: ['eventos:ver-ativo'],
    });
  });

  it('should expose the events route in the menu only to users with events:read', () => {
    const menuItem = allMenuItems.find((item) => item.id === 'eventos');

    expect(menuItem).toMatchObject({
      route: '/eventos',
      roles: ['eventos:read'],
    });
  });

  it('should link card directly to event seats and show Abrir bilheteria when emission window is open', () => {
    const inicioAberto = new Date(Date.now() + 30 * 60_000).toISOString();
    const fimAberto = new Date(Date.now() + 150 * 60_000).toISOString();
    const aberto: EventoDto = {
      ...evento,
      id: 'event-open',
      antecedencia_emissao_hora: 2,
      tempo_tolerancia: 30,
      status: 'Não Iniciado',
      data_horario_inicio: inicioAberto,
      data_horario_fim: fimAberto,
    };

    expect(fixture.componentInstance.obterRotuloStatus(aberto)).toBe('Emissão aberta');
    expect(fixture.componentInstance.obterStatusVariant(aberto)).toBe('success');
    expect(
      fixture.componentInstance.obterStatusVariant({ ...evento, status: 'Cancelado' }),
    ).toBe('destructive');

    const assentosLink = fixture.debugElement
      .query(By.css('[data-testid="evento-card-assentos"]'))
      .injector.get(RouterLink);
    expect(assentosLink.urlTree?.toString()).toBe('/eventos/event-1/assentos');
  });

  it('should show return button to Evento do Dia when voltar=evento-do-dia and to Bilheteria when voltar=bilheteria', () => {
    expect(
      fixture.nativeElement.querySelector('[data-testid="eventos-voltar-evento-do-dia"]'),
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="eventos-voltar-bilheteria"]'),
    ).toBeNull();

    queryParams$.next(convertToParamMap({ voltar: 'evento-do-dia' }));
    fixture.detectChanges();

    const voltarEventoDia = fixture.debugElement
      .query(By.css('[data-testid="eventos-voltar-evento-do-dia"]'))
      .injector.get(RouterLink);
    expect(voltarEventoDia.urlTree?.toString()).toBe('/evento-do-dia');

    queryParams$.next(convertToParamMap({ voltar: 'bilheteria' }));
    fixture.detectChanges();

    const voltarBilheteria = fixture.debugElement
      .query(By.css('[data-testid="eventos-voltar-bilheteria"]'))
      .injector.get(RouterLink);
    expect(voltarBilheteria.urlTree?.toString()).toBe('/ingressos/emitir');
  });
});
