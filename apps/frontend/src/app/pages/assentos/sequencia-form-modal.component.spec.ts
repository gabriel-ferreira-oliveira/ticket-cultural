import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { UiCdkDialogRef } from '../../shared/components/ui/dialog/ui-dialog.types';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { SequenciaFormModalComponent } from './sequencia-form-modal.component';

describe('SequenciaFormModalComponent', () => {
  let fixture: ComponentFixture<SequenciaFormModalComponent>;
  let component: SequenciaFormModalComponent;
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };
  let assentosServiceMock: {
    previsualizarSequencia: ReturnType<typeof vi.fn>;
    criarSequencia: ReturnType<typeof vi.fn>;
  };

  const setup = async (): Promise<void> => {
    dialogRefMock = { close: vi.fn() };
    assentosServiceMock = {
      previsualizarSequencia: vi.fn().mockReturnValue(
        of({
          assentos: [
            {
              identificacao: 'A1',
              fila: 'A',
              numero: 1,
              tipo: 'SIMPLES',
              preferencial: false,
            },
          ],
          conflitos: [],
          quantidade: 1,
        }),
      ),
      criarSequencia: vi.fn().mockReturnValue(of([{ id: 'assento-1' }])),
    };

    await TestBed.configureTestingModule({
      imports: [SequenciaFormModalComponent],
      providers: [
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

    fixture = TestBed.createComponent(SequenciaFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  it('mostra a prévia sem gravar', async () => {
    await setup();
    component.previsualizar();

    expect(assentosServiceMock.previsualizarSequencia).toHaveBeenCalledWith({
      prefixo: 'A',
      inicio: 1,
      fim: 10,
      tipo: 'SIMPLES',
      preferencial: false,
    });
    expect(assentosServiceMock.criarSequencia).not.toHaveBeenCalled();
    expect(component.previa()?.quantidade).toBe(1);
    expect(component.podeSalvar()).toBe(true);
  });

  it('não grava quando a prévia tem conflitos', async () => {
    await setup();
    assentosServiceMock.previsualizarSequencia.mockReturnValue(
      of({
        assentos: [
          {
            identificacao: 'A1',
            fila: 'A',
            numero: 1,
            tipo: 'SIMPLES',
            preferencial: false,
          },
        ],
        conflitos: ['A1'],
        quantidade: 1,
      }),
    );

    component.previsualizar();
    expect(component.podeSalvar()).toBe(false);
    component.salvar();
    expect(assentosServiceMock.criarSequencia).not.toHaveBeenCalled();
  });

  it('rejeita intervalo inválido antes de chamar a API', async () => {
    await setup();
    component.form.controls.inicio.setValue(10);
    component.form.controls.fim.setValue(2);
    component.previsualizar();

    expect(component.erro()).toBe('O início não pode ser maior que o fim.');
    expect(assentosServiceMock.previsualizarSequencia).not.toHaveBeenCalled();
  });
});
