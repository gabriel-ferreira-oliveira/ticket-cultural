import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import {
  EventoFormModalComponent,
  type EventoFormModalData,
} from './evento-form-modal.component';
import type { EventosService } from './eventos.service';

describe('EventoFormModalComponent', () => {
  let fixture: ComponentFixture<EventoFormModalComponent>;
  let component: EventoFormModalComponent;
  let httpMock: HttpTestingController;
  const dialogRefMock = { close: vi.fn() };
  const dialogServiceMock = { confirm: vi.fn() };
  const eventosServiceMock = {
    create: vi.fn(),
    update: vi.fn(),
  } as unknown as EventosService;

  const organizadoresResposta = [
    {
      id: 'org-outro',
      nome: 'Associação Cultural',
      sigla: 'AC',
      contato: '(62) 9999-0001',
      email: 'ac@example.test',
      ativo: true,
    },
    {
      id: 'org-secult',
      nome: 'Secretaria de Estado da Cultura',
      sigla: 'SECULT',
      contato: '(62) 3201-0000',
      email: 'contato@secult.go.gov.br',
      ativo: true,
    },
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    const modalData: EventoFormModalData = {
      mode: 'create',
      initialData: null,
      readOnly: false,
      entityLabel: 'Evento',
      service: eventosServiceMock,
    };

    await TestBed.configureTestingModule({
      imports: [EventoFormModalComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UI_DIALOG_DATA, useValue: modalData },
        { provide: UiCdkDialogRef, useValue: dialogRefMock },
        { provide: UiDialogService, useValue: dialogServiceMock },
        {
          provide: FormErrorHandlerService,
          useValue: {
            applyToForm: vi
              .fn()
              .mockReturnValue({ level: 'business', bannerMessage: null }),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventoFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiUrl}/organizadores/opcoes`);
    req.flush(organizadoresResposta);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('pré-preenche SECULT, antecedência 1h e tolerância 15min sem marcar formulário como alterado', () => {
    expect(component.form.controls.id_organizador.value).toBe('org-secult');
    expect(component.form.controls.antecedencia_emissao_hora.value).toBe(1);
    expect(component.form.controls.tempo_tolerancia.value).toBe(15);
    expect(component.hasUnsavedChanges()).toBe(false);
  });

  it('copia data de início para data de término sem mexer na hora e respeita edição manual', () => {
    component.form.controls.dataInicio.setValue('2026-12-20');
    component.form.controls.horaInicio.setValue('19:00');
    fixture.detectChanges();

    expect(component.form.controls.dataFim.value).toBe('2026-12-20');
    expect(component.form.controls.horaFim.value).toBe('');

    // Usuário altera manualmente a data de término -> mudanças futuras na data de início não sobrescrevem
    component.form.controls.dataFim.setValue('2026-12-21');
    component.onEndDateUserInput();
    component.form.controls.dataInicio.setValue('2026-12-19');

    expect(component.form.controls.dataFim.value).toBe('2026-12-21');
  });

  it('aplica atalho de duração, calcula resumo e prévia da janela de bilheteria', () => {
    component.form.controls.dataInicio.setValue('2026-12-20');
    component.form.controls.horaInicio.setValue('19:00');
    fixture.detectChanges();

    component.aplicarDuracaoHoras(2);
    fixture.detectChanges();

    expect(component.form.controls.dataFim.value).toBe('2026-12-20');
    expect(component.form.controls.horaFim.value).toBe('21:00');
    expect(component.resumoDuracao()).toBe('Duração: 2h');
    expect(component.previaJanelaEmissao()).toBe(
      'Bilheteria aberta de 18:00 até 19:15.',
    );
  });

  it('valida término anterior ao início e envia payload ISO correto ao salvar', () => {
    (eventosServiceMock.create as ReturnType<typeof vi.fn>).mockReturnValue(
      of({ id: 'evt-1' }),
    );

    component.form.patchValue({
      titulo: 'Concerto de Natal',
      descricao: 'Apresentação especial',
      dataInicio: '2026-12-20',
      horaInicio: '20:00',
      dataFim: '2026-12-20',
      horaFim: '19:00',
    });
    expect(component.erroPeriodo()).toBe(
      'O término deve ser posterior ao início do evento.',
    );

    component.form.controls.horaFim.setValue('22:00');
    component.onSubmit();

    expect(eventosServiceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id_organizador: 'org-secult',
        titulo: 'Concerto de Natal',
        descricao: 'Apresentação especial',
        antecedencia_emissao_hora: 1,
        tempo_tolerancia: 15,
      }),
    );
    expect(dialogRefMock.close).toHaveBeenCalledWith({ id: 'evt-1' });
  });

  it('pede confirmação ao fechar quando há dados preenchidos não salvos', () => {
    dialogServiceMock.confirm.mockReturnValueOnce(of(false));
    component.form.controls.titulo.setValue('Rascunho');
    component.form.controls.titulo.markAsDirty();

    component.onClose();

    expect(dialogServiceMock.confirm).toHaveBeenCalledTimes(1);
    expect(dialogRefMock.close).not.toHaveBeenCalled();

    dialogServiceMock.confirm.mockReturnValueOnce(of(true));
    component.onClose();
    expect(dialogRefMock.close).toHaveBeenCalledWith(undefined);
  });

  it('rola, foca o primeiro campo obrigatório e exibe resumo clicável ao tentar salvar inválido', () => {
    const tituloInput = fixture.nativeElement.querySelector(
      '[data-testid="input-titulo"]',
    ) as HTMLInputElement;
    const scrollSpy = vi.fn();
    const focusSpy = vi.fn();
    tituloInput.scrollIntoView = scrollSpy;
    tituloInput.focus = focusSpy;

    component.onSubmit();
    fixture.detectChanges();

    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(
      fixture.nativeElement.querySelector('[data-testid="evento-form-invalid-summary"]'),
    ).toBeTruthy();
    expect(eventosServiceMock.create).not.toHaveBeenCalled();
  });

  it('aplica máscara dd/mm/aaaa e formato 24h independente do idioma do navegador', () => {
    const dataInput = fixture.nativeElement.querySelector(
      '[data-testid="input-dataInicio"]',
    ) as HTMLInputElement;
    const horaInput = fixture.nativeElement.querySelector(
      '[data-testid="input-horaInicio"]',
    ) as HTMLInputElement;

    dataInput.value = '20122026';
    dataInput.dispatchEvent(new Event('input'));
    horaInput.value = '2200';
    horaInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(dataInput.value).toBe('20/12/2026');
    expect(component.dataInicioTexto()).toBe('20/12/2026');
    expect(component.form.controls.dataInicio.value).toBe('2026-12-20');
    expect(component.dataFimTexto()).toBe('20/12/2026');

    expect(horaInput.value).toBe('22:00');
    expect(component.horaInicioTexto()).toBe('22:00');
    expect(component.form.controls.horaInicio.value).toBe('22:00');
    expect(component.getFieldError('horaInicio')).toBeNull();

    component.aplicarDuracaoHoras(2);
    fixture.detectChanges();
    expect(component.dataFimTexto()).toBe('21/12/2026');
    expect(component.horaFimTexto()).toBe('00:00');
  });

  it('rejeita datas inválidas de calendário e horas acima de 23:59', () => {
    const dataInput = fixture.nativeElement.querySelector(
      '[data-testid="input-dataInicio"]',
    ) as HTMLInputElement;
    const horaInput = fixture.nativeElement.querySelector(
      '[data-testid="input-horaInicio"]',
    ) as HTMLInputElement;

    dataInput.value = '31022026';
    dataInput.dispatchEvent(new Event('input'));
    horaInput.value = '2500';
    horaInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.getFieldError('dataInicio')).toBe(
      'Informe uma data válida (dd/mm/aaaa).',
    );
    expect(component.getFieldError('horaInicio')).toBe(
      'Informe um horário válido (00:00 a 23:59).',
    );
  });

  it('sincroniza texto dd/mm/aaaa ao selecionar data pelo seletor de calendário nativo', () => {
    const picker = fixture.nativeElement.querySelector(
      '[data-testid="native-picker-dataInicio"]',
    ) as HTMLInputElement;

    picker.value = '2026-12-25';
    picker.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(component.form.controls.dataInicio.value).toBe('2026-12-25');
    expect(component.dataInicioTexto()).toBe('25/12/2026');
    expect(component.dataFimTexto()).toBe('25/12/2026');
  });
});
