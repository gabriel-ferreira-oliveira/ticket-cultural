import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import type { CrudResourceMetaDto, IngressoDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { IngressosPageComponent } from './ingressos-page.component';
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
  emitidoEm: '2026-12-08T18:00:00.000Z',
  canceladoEm: null,
  motivoCancelamento: null,
  viasImpressas: 1,
  ingressoOrigemId: null,
  assentos: [],
  dependentes: [],
  assentosIdentificacao: ['A1'],
  dependentesNomes: [],
  version: 1,
  createdAt: '2026-12-08T18:00:00.000Z',
  updatedAt: '2026-12-08T18:00:00.000Z',
};

const meta: CrudResourceMetaDto = {
  resource: 'ingressos',
  filters: { resource: 'ingressos', fields: [] },
  createForm: { mode: 'create', fields: [] },
  updateForm: { mode: 'update', fields: [] },
};

interface Mocks {
  ingressos: {
    getMeta: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    reimprimir: ReturnType<typeof vi.fn>;
    cancelar: ReturnType<typeof vi.fn>;
  };
  router: { navigate: ReturnType<typeof vi.fn> };
  toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
}

describe('IngressosPageComponent', () => {
  let component: IngressosPageComponent;
  let mocks: Mocks;

  beforeEach(async () => {
    mocks = {
      ingressos: {
        getMeta: vi.fn().mockReturnValue(of(meta)),
        findAll: vi.fn().mockReturnValue(
          of({
            items: [ingresso],
            total: 1,
            page: 1,
            limit: 10,
          }),
        ),
        findOne: vi.fn().mockReturnValue(of(ingresso)),
        reimprimir: vi.fn().mockReturnValue(
          of({
            numero: ingresso.numero,
            titularNome: ingresso.titularNome,
            titularCpfMascarado: '********725',
            eventoTitulo: ingresso.eventoTitulo,
            eventoInicio: ingresso.eventoInicio,
            assentos: [],
            dependentes: [],
            viasImpressas: 2,
            emitidoEm: ingresso.emitidoEm,
            substituiViaAnterior: true,
            status: 'VALIDO' as const,
          }),
        ),
        cancelar: vi.fn().mockReturnValue(
          of({ ...ingresso, status: 'CANCELADO' as const }),
        ),
      },
      router: { navigate: vi.fn().mockResolvedValue(true) },
      toast: { success: vi.fn(), error: vi.fn() },
    };

    await TestBed.configureTestingModule({
      imports: [IngressosPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: IngressosService, useValue: mocks.ingressos },
        { provide: Router, useValue: mocks.router },
        { provide: ToastService, useValue: mocks.toast },
        {
          provide: AuthService,
          useValue: {
            hasRole: vi.fn().mockReturnValue(true),
            isAuth: vi.fn().mockReturnValue(true),
          },
        },
        {
          provide: UiDialogService,
          useValue: { open: vi.fn(), confirm: vi.fn() },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(IngressosPageComponent);
    component = fixture.componentInstance;
  });

  it('não exibe o botão padrão de criação e oferece a rota de nova reserva', () => {
    expect(component.pageConfig.showCreateButton).toBe(false);

    const acao = component.pageConfig.headerActions?.[0];
    expect(acao?.permission).toBe('ingressos:emitir');
    acao?.handler();

    expect(mocks.router.navigate).toHaveBeenCalledWith(['/ingressos/emitir']);
  });

  it('reimprime com motivo e abre o comprovante para impressão', () => {
    component.abrirReimprimir(ingresso);
    component.alterarMotivoReimpressao({
      target: { value: 'FALHA_IMPRESSAO' },
    } as unknown as Event);
    component.confirmarReimpressao();

    expect(mocks.ingressos.reimprimir).toHaveBeenCalledWith('1', {
      motivo: 'FALHA_IMPRESSAO',
      version: 1,
    });
    expect(mocks.toast.success).toHaveBeenCalled();
    expect(mocks.router.navigate).toHaveBeenCalledWith(
      ['/ingressos', '1', 'comprovante'],
      { queryParams: { imprimir: 1 } },
    );
    expect(component.reimprimirIngresso()).toBeNull();
  });

  it('exige motivo para cancelar e então cancela o ingresso', () => {
    component.abrirCancelar(ingresso);
    component.alterarMotivoCancelamento({
      target: { value: '   ' },
    } as unknown as Event);
    component.confirmarCancelamento();

    expect(mocks.ingressos.cancelar).not.toHaveBeenCalled();
    expect(component.erro()).toBe('Informe o motivo do cancelamento');

    component.alterarMotivoCancelamento({
      target: { value: 'Desistência' },
    } as unknown as Event);
    component.confirmarCancelamento();

    expect(mocks.ingressos.cancelar).toHaveBeenCalledWith('1', {
      motivo: 'Desistência',
      version: 1,
    });
    expect(mocks.toast.success).toHaveBeenCalled();
    expect(component.cancelarIngresso()).toBeNull();
  });

  it('fecha os modais limpando o erro', () => {
    component.abrirReimprimir(ingresso);
    component.fecharReimprimir();
    expect(component.reimprimirIngresso()).toBeNull();

    component.abrirCancelar(ingresso);
    component.fecharCancelar();
    expect(component.cancelarIngresso()).toBeNull();
    expect(component.erro()).toBeNull();
  });

  it('renderiza os ingressos como ticket cards com número, evento, titular e assento', () => {
    const fixture = TestBed.createComponent(IngressosPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    const card = host.querySelector('[data-testid="ingresso-card"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('2026-000001');
    expect(card?.textContent).toContain('Concerto de Inverno');
    expect(card?.textContent).toContain('Maria Souza');
    expect(card?.textContent).toContain('A1');
  });

  it('filtra por eventoId quando recebido via query param e permite voltar para a bilheteria', async () => {
    const query$ = new BehaviorSubject(
      convertToParamMap({
        eventoId: ingresso.eventoId,
        voltar: 'bilheteria',
      }),
    );

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [IngressosPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: IngressosService, useValue: mocks.ingressos },
        { provide: Router, useValue: mocks.router },
        { provide: ToastService, useValue: mocks.toast },
        {
          provide: AuthService,
          useValue: {
            hasRole: vi.fn().mockReturnValue(true),
            isAuth: vi.fn().mockReturnValue(true),
          },
        },
        {
          provide: UiDialogService,
          useValue: { open: vi.fn(), confirm: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: query$.value },
            queryParamMap: query$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(IngressosPageComponent);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    expect(mocks.ingressos.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        filters: [{ field: 'eventoId', operator: 'eq', value: ingresso.eventoId }],
      }),
    );

    const btnVoltar = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="btn-voltar-bilheteria"]',
    ) as HTMLButtonElement | null;
    expect(btnVoltar).not.toBeNull();
    btnVoltar?.click();

    expect(mocks.router.navigate).toHaveBeenCalledWith(['/ingressos/emitir'], {
      queryParams: { eventoId: ingresso.eventoId },
    });
  });
});
