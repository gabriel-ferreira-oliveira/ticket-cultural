import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { AssentoDetalheDto } from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { AssentoFormModalComponent } from './assento-form-modal.component';
import type { AssentoFormModalData } from './assento-form-modal.component';

describe('AssentoFormModalComponent', () => {
  let fixture: ComponentFixture<AssentoFormModalComponent>;
  let component: AssentoFormModalComponent;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };
  let assentosServiceMock: {
    criar: ReturnType<typeof vi.fn>;
    alterar: ReturnType<typeof vi.fn>;
  };

  const assentoComIngressos: AssentoDetalheDto = {
    id: 'assento-1',
    fila: 'A',
    numero: 1,
    identificacao: 'A1',
    tipo: 'SIMPLES',
    preferencial: false,
    version: 3,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ultimoUsuarioId: null,
    temIngresso: true,
    temIngressoFuturo: true,
  };

  const setup = async (data: AssentoFormModalData): Promise<void> => {
    dialogRefMock = { close: vi.fn() };
    assentosServiceMock = {
      criar: vi.fn().mockReturnValue(of({})),
      alterar: vi.fn().mockReturnValue(of({})),
    };

    await TestBed.configureTestingModule({
      imports: [AssentoFormModalComponent],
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

    fixture = TestBed.createComponent(AssentoFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  it('valida a identificação e cadastra em maiúsculas', async () => {
    await setup({ mode: 'create' });
    component.form.controls.identificacao.setValue('inválido');
    component.salvar();

    expect(assentosServiceMock.criar).not.toHaveBeenCalled();
    expect(component.form.controls.identificacao.invalid).toBe(true);

    component.form.controls.identificacao.setValue('c14');
    component.salvar();

    expect(assentosServiceMock.criar).toHaveBeenCalledWith({
      identificacao: 'C14',
      tipo: 'SIMPLES',
      preferencial: false,
    });
    expect(dialogRefMock.close).toHaveBeenCalledWith({
      saved: true,
      continuar: false,
      tipo: 'SIMPLES',
    });
  });

  it('bloqueia identificação e tipo quando há ingressos', async () => {
    await setup({ mode: 'edit', assento: assentoComIngressos });

    expect(component.identificacaoBloqueada()).toBe(true);
    expect(component.tipoBloqueado()).toBe(true);
    expect(component.form.controls.identificacao.disabled).toBe(true);
    expect(component.form.controls.tipo.disabled).toBe(true);

    const host = fixture.nativeElement as HTMLElement;
    const identificacaoHost = host.querySelector(
      '[data-testid="assento-identificacao-input"]',
    ) as HTMLElement;
    const identificacao = identificacaoHost.querySelector(
      'input',
    ) as HTMLInputElement;
    const tipos = Array.from(
      host.querySelectorAll('[data-testid="assento-tipo-radio"]'),
    ) as HTMLInputElement[];
    expect(identificacao.disabled).toBe(true);
    expect(tipos.length).toBeGreaterThan(0);
    expect(tipos.every((radio) => radio.disabled)).toBe(true);
  });

  it('permite salvar e cadastrar outro mantendo o tipo', async () => {
    await setup({ mode: 'create', tipoInicial: 'DUPLO' });
    component.form.controls.identificacao.setValue('b5');
    component.salvar(true);

    expect(assentosServiceMock.criar).toHaveBeenCalledWith({
      identificacao: 'B5',
      tipo: 'DUPLO',
      preferencial: false,
    });
    expect(dialogRefMock.close).toHaveBeenCalledWith({
      saved: true,
      continuar: true,
      tipo: 'DUPLO',
    });
  });
});
