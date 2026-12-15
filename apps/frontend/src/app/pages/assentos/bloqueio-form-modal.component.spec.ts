import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { BloqueioDto } from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { BloqueioFormModalComponent } from './bloqueio-form-modal.component';
import type { BloqueioFormModalData } from './bloqueio-form-modal.component';

const bloqueio: BloqueioDto = {
  id: 'bloqueio-1',
  assentoId: 'assento-1',
  eventoId: 'evento-1',
  motivo: 'MANUTENCAO',
  abrangencia: 'EVENTO',
  observacao: 'Interdição',
  usuarioId: 1,
  bloqueadoEm: '2026-01-02T10:00:00.000Z',
  desbloqueadoEm: null,
  usuarioDesbloqueioId: null,
  version: 2,
};

describe('BloqueioFormModalComponent', () => {
  let fixture: ComponentFixture<BloqueioFormModalComponent>;
  let component: BloqueioFormModalComponent;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };
  let assentosServiceMock: {
    bloquear: ReturnType<typeof vi.fn>;
    editarBloqueio: ReturnType<typeof vi.fn>;
  };

  const setup = async (data: BloqueioFormModalData): Promise<void> => {
    dialogRefMock = { close: vi.fn() };
    assentosServiceMock = {
      bloquear: vi.fn().mockReturnValue(of([bloqueio])),
      editarBloqueio: vi.fn().mockReturnValue(of(bloqueio)),
    };

    await TestBed.configureTestingModule({
      imports: [BloqueioFormModalComponent],
      providers: [
        { provide: UI_DIALOG_DATA, useValue: data },
        { provide: UiCdkDialogRef, useValue: dialogRefMock },
        { provide: AssentosService, useValue: assentosServiceMock },
        {
          provide: ToastService,
          useValue: { success: vi.fn(), error: vi.fn() },
        },
        {
          provide: FormErrorHandlerService,
          useValue: {
            classifyError: vi.fn((error: unknown) => ({
              message: String(error),
            })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BloqueioFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  it('bloqueia todos os eventos com manutenção quando não há evento', async () => {
    await setup({
      mode: 'create',
      assentos: [{ id: 'assento-1', identificacao: 'A1' }],
      eventos: [],
    });

    expect(component.abrangencia()).toBe('TODOS');
    component.salvar();

    expect(assentosServiceMock.bloquear).toHaveBeenCalledWith({
      assentoIds: ['assento-1'],
      motivo: 'MANUTENCAO',
      abrangencia: 'TODOS',
      eventoId: null,
      observacao: null,
    });
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('usa o evento selecionado na página ao criar bloqueio', async () => {
    await setup({
      mode: 'create',
      assentos: [{ id: 'assento-1', identificacao: 'A1' }],
      eventoIdSelecionado: 'evento-1',
      eventos: [
        {
          id: 'evento-1',
          nome: 'Espetáculo',
          inicio: '2026-12-20T19:00:00.000Z',
        },
      ],
    });

    expect(component.abrangencia()).toBe('EVENTO');
    expect(component.eventoId()).toBe('evento-1');
    component.salvar();

    expect(assentosServiceMock.bloquear).toHaveBeenCalledWith(
      expect.objectContaining({
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      }),
    );
  });

  it('edita bloqueio com versão e observação', async () => {
    await setup({
      mode: 'edit',
      bloqueio,
      identificacao: 'A1',
      eventos: [
        {
          id: 'evento-1',
          nome: 'Espetáculo',
          inicio: '2026-12-20T19:00:00.000Z',
        },
      ],
    });

    component.salvar();

    expect(assentosServiceMock.editarBloqueio).toHaveBeenCalledWith(
      'bloqueio-1',
      {
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
        observacao: 'Interdição',
        version: 2,
      },
    );
  });

  it('não permite reserva para todos os eventos', async () => {
    await setup({
      mode: 'create',
      assentos: [{ id: 'assento-1', identificacao: 'A1' }],
      eventos: [],
    });

    component.form.controls.motivo.setValue('RESERVA');
    expect(component.podeSalvar()).toBe(false);
    component.salvar();
    expect(assentosServiceMock.bloquear).not.toHaveBeenCalled();
  });

  it('oculta abrangência e segundo seletor quando travarEvento está ativo', async () => {
    await setup({
      mode: 'create',
      assentos: [{ id: 'assento-1', identificacao: 'A1' }],
      eventoIdSelecionado: 'evento-1',
      travarEvento: true,
      eventoSelecionado: {
        id: 'evento-1',
        nome: 'Quarta Cultural',
        inicio: '2026-12-29T19:00:00',
        organizadorSigla: 'CDC',
      },
      eventos: [],
    });

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="bloqueio-evento-travado"]')?.textContent).toContain(
      'Quarta Cultural',
    );
    expect(host.querySelector('select[formControlName="eventoId"]')).toBeNull();

    component.salvar();
    expect(assentosServiceMock.bloquear).toHaveBeenCalledWith({
      assentoIds: ['assento-1'],
      motivo: 'RESERVA',
      abrangencia: 'EVENTO',
      eventoId: 'evento-1',
      observacao: null,
    });
  });

  it('trava em manutenção global quando travarGlobal está ativo', async () => {
    await setup({
      mode: 'create',
      assentos: [{ id: 'assento-1', identificacao: 'A1' }],
      travarGlobal: true,
      eventos: [],
    });

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="bloqueio-global-travado"]')).not.toBeNull();
    expect(host.querySelector('select[formControlName="eventoId"]')).toBeNull();

    component.salvar();
    expect(assentosServiceMock.bloquear).toHaveBeenCalledWith({
      assentoIds: ['assento-1'],
      motivo: 'MANUTENCAO',
      abrangencia: 'TODOS',
      eventoId: null,
      observacao: null,
    });
  });
});
