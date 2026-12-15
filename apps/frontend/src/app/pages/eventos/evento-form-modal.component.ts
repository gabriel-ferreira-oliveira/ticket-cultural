import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import type { EventoDto, OrganizadorDto } from '@repo/utils';
import { environment } from '../../../environments/environment';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import {
  focusElementWithAttention,
  focusFirstInvalidControl,
} from '../../shared/utils/form-focus.util';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import type { EventosService } from './eventos.service';

export interface EventoFormModalData {
  mode: 'create' | 'edit';
  initialData: EventoDto | null;
  readOnly?: boolean;
  entityLabel: string;
  service: EventosService;
}

const DEFAULT_ANTECEDENCIA_HORAS = 1;
const DEFAULT_TOLERANCIA_MINUTOS = 15;
const SECULT_SIGLA = 'SECULT';
const SECULT_NOME_FRAGMENT = 'secretaria de estado da cultura';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() + 1 === month &&
    parsed.getDate() === day
  );
}

function isoParaDataBr(iso: string): string {
  if (!iso) {
    return '';
  }
  if (!isValidIsoDate(iso)) {
    return iso;
  }
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

function dataBrParaIso(br: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!match) {
    return null;
  }
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidIsoDate(iso) ? iso : null;
}

function aplicarMascaraDataBr(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function aplicarMascaraHora24(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function dataIsoValidaValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const val = String(control.value ?? '').trim();
  if (!val) {
    return null;
  }
  return isValidIsoDate(val) ? null : { dataInvalida: true };
}

function hora24hValidaValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const val = String(control.value ?? '').trim();
  if (!val) {
    return null;
  }
  return TIME_24H_RE.test(val) ? null : { horaInvalida: true };
}

function splitLocalDateTime(
  value: string | Date | null | undefined,
): { date: string; time: string } {
  if (!value) {
    return { date: '', time: '' };
  }
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { date: '', time: '' };
  }
  return {
    date: `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`,
    time: `${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`,
  };
}

function combineLocalDateTime(date: string, time: string): Date | null {
  if (!isValidIsoDate(date) || !TIME_24H_RE.test(time)) {
    return null;
  }
  const parsed = new Date(`${date}T${time}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatClock(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatShortDayClock(date: Date, reference: Date): string {
  const sameDay =
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate();
  if (sameDay) {
    return formatClock(date);
  }
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)} às ${formatClock(date)}`;
}

function periodoValidoValidator(
  group: AbstractControl,
): ValidationErrors | null {
  const start = combineLocalDateTime(
    String(group.get('dataInicio')?.value ?? ''),
    String(group.get('horaInicio')?.value ?? ''),
  );
  const end = combineLocalDateTime(
    String(group.get('dataFim')?.value ?? ''),
    String(group.get('horaFim')?.value ?? ''),
  );
  if (!start || !end) {
    return null;
  }
  return end.getTime() <= start.getTime() ? { terminoAnteriorInicio: true } : null;
}

function pickDefaultOrganizadorId(
  organizadores: readonly OrganizadorDto[],
): string {
  const secult = organizadores.find((org) => {
    const sigla = org.sigla?.trim().toUpperCase() ?? '';
    const nome = (org.nome ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    return sigla === SECULT_SIGLA || nome.includes(SECULT_NOME_FRAGMENT);
  });
  if (secult) {
    return secult.id;
  }
  return organizadores.length === 1 ? organizadores[0].id : '';
}

@Component({
  selector: 'app-evento-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent],
  templateUrl: './evento-form-modal.component.html',
  styleUrl: './evento-form-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventoFormModalComponent implements OnInit {
  readonly data = inject<EventoFormModalData>(UI_DIALOG_DATA);
  private readonly dialogRef = inject<UiCdkDialogRef<unknown>>(UiCdkDialogRef);
  private readonly dialogService = inject(UiDialogService);
  private readonly http = inject(HttpClient);
  private readonly errorHandler = inject(FormErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly initialStart = splitLocalDateTime(
    this.data.initialData?.data_horario_inicio,
  );
  private readonly initialEnd = splitLocalDateTime(
    this.data.initialData?.data_horario_fim,
  );
  private endDateEditedManually = this.data.mode === 'edit';

  readonly organizadores = signal<OrganizadorDto[]>([]);
  readonly loadingOrganizadores = signal<boolean>(true);
  readonly organizadoresError = signal<string | null>(null);
  readonly submitting = signal<boolean>(false);
  readonly bannerError = signal<string | null>(null);
  readonly submitAttempted = signal<boolean>(false);
  private readonly validationTick = signal<number>(0);

  readonly dataInicioTexto = signal(isoParaDataBr(this.initialStart.date));
  readonly dataFimTexto = signal(isoParaDataBr(this.initialEnd.date));
  readonly horaInicioTexto = signal(this.initialStart.time);
  readonly horaFimTexto = signal(this.initialEnd.time);

  readonly form = new FormGroup(
    {
      id_organizador: new FormControl(
        this.data.initialData?.id_organizador ?? '',
        { nonNullable: true, validators: [Validators.required] },
      ),
      titulo: new FormControl(this.data.initialData?.titulo ?? '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      descricao: new FormControl(this.data.initialData?.descricao ?? '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      dataInicio: new FormControl(this.initialStart.date, {
        nonNullable: true,
        validators: [Validators.required, dataIsoValidaValidator],
      }),
      horaInicio: new FormControl(this.initialStart.time, {
        nonNullable: true,
        validators: [Validators.required, hora24hValidaValidator],
      }),
      dataFim: new FormControl(this.initialEnd.date, {
        nonNullable: true,
        validators: [Validators.required, dataIsoValidaValidator],
      }),
      horaFim: new FormControl(this.initialEnd.time, {
        nonNullable: true,
        validators: [Validators.required, hora24hValidaValidator],
      }),
      antecedencia_emissao_hora: new FormControl<number>(
        this.data.initialData?.antecedencia_emissao_hora ??
          DEFAULT_ANTECEDENCIA_HORAS,
        {
          nonNullable: true,
          validators: [Validators.required, Validators.min(0)],
        },
      ),
      tempo_tolerancia: new FormControl<number>(
        this.data.initialData?.tempo_tolerancia ?? DEFAULT_TOLERANCIA_MINUTOS,
        {
          nonNullable: true,
          validators: [Validators.required, Validators.min(0)],
        },
      ),
    },
    { validators: [periodoValidoValidator] },
  );

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly modalTitle = computed(() => {
    if (this.data.readOnly) {
      return `Visualizar ${this.data.entityLabel}`;
    }
    return this.data.mode === 'create'
      ? `Novo ${this.data.entityLabel}`
      : `Editar ${this.data.entityLabel}`;
  });

  readonly modalSubtitle = computed(() =>
    this.data.mode === 'create'
      ? 'Organizador e regras de emissão já vêm pré-preenchidos e podem ser ajustados.'
      : 'Atualize os dados do evento cultural.',
  );

  readonly podeAplicarAtalhoDuracao = computed(() => {
    const v = this.formValue();
    return Boolean(v.dataInicio && v.horaInicio && !this.data.readOnly);
  });

  readonly resumoDuracao = computed<string | null>(() => {
    const v = this.formValue();
    const start = combineLocalDateTime(v.dataInicio ?? '', v.horaInicio ?? '');
    const end = combineLocalDateTime(v.dataFim ?? '', v.horaFim ?? '');
    if (!start || !end) {
      return null;
    }
    const diffMinutes = Math.round((end.getTime() - start.getTime()) / 60_000);
    if (diffMinutes <= 0) {
      return null;
    }
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    if (hours > 0 && minutes > 0) {
      return `Duração: ${hours}h ${minutes}min`;
    }
    if (hours > 0) {
      return `Duração: ${hours}h`;
    }
    return `Duração: ${minutes}min`;
  });

  readonly previaJanelaEmissao = computed<string | null>(() => {
    const v = this.formValue();
    const start = combineLocalDateTime(v.dataInicio ?? '', v.horaInicio ?? '');
    if (!start) {
      return null;
    }
    const antecedencia = Number(v.antecedencia_emissao_hora ?? 0);
    const tolerancia = Number(v.tempo_tolerancia ?? 0);
    if (Number.isNaN(antecedencia) || Number.isNaN(tolerancia) || antecedencia < 0 || tolerancia < 0) {
      return null;
    }

    const abreEm = new Date(start.getTime() - antecedencia * 3_600_000);
    const fechaPorTolerancia = new Date(start.getTime() + tolerancia * 60_000);
    const end = combineLocalDateTime(v.dataFim ?? '', v.horaFim ?? '');
    const fechaEm =
      end && end.getTime() > start.getTime() && end.getTime() < fechaPorTolerancia.getTime()
        ? end
        : fechaPorTolerancia;

    return `Bilheteria aberta de ${formatShortDayClock(abreEm, start)} até ${formatShortDayClock(fechaEm, start)}.`;
  });

  readonly erroPeriodo = computed(() => {
    this.formValue();
    return this.form.hasError('terminoAnteriorInicio')
      ? 'O término deve ser posterior ao início do evento.'
      : null;
  });

  readonly invalidFieldSummaries = computed(() => {
    this.formValue();
    this.validationTick();
    if (!this.submitAttempted()) {
      return [];
    }
    const labels: ReadonlyArray<{
      key: keyof EventoFormModalComponent['form']['controls'];
      label: string;
    }> = [
      { key: 'id_organizador', label: 'Organizador' },
      { key: 'titulo', label: 'Título' },
      { key: 'descricao', label: 'Descrição' },
      { key: 'dataInicio', label: 'Data de início' },
      { key: 'horaInicio', label: 'Hora de início' },
      { key: 'dataFim', label: 'Data de término' },
      { key: 'horaFim', label: 'Hora de término' },
      { key: 'antecedencia_emissao_hora', label: 'Antecedência' },
      { key: 'tempo_tolerancia', label: 'Tolerância' },
    ];
    return labels.filter(({ key }) => this.form.controls[key].invalid);
  });

  constructor() {
    if (this.data.readOnly) {
      this.form.disable();
    }

    this.form.controls.dataInicio.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((newStartDate) => {
        if (!newStartDate) {
          this.dataInicioTexto.set('');
          return;
        }
        if (isValidIsoDate(newStartDate)) {
          this.dataInicioTexto.set(isoParaDataBr(newStartDate));
          const currentEndDate = this.form.controls.dataFim.value;
          if (!this.endDateEditedManually || !currentEndDate) {
            this.form.controls.dataFim.setValue(newStartDate, { emitEvent: true });
          }
        }
      });

    this.form.controls.dataFim.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((newEndDate) => {
        if (!newEndDate) {
          this.dataFimTexto.set('');
        } else if (isValidIsoDate(newEndDate)) {
          this.dataFimTexto.set(isoParaDataBr(newEndDate));
        }
      });

    this.form.controls.horaInicio.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((newStartTime) => {
        if (!newStartTime || TIME_24H_RE.test(newStartTime)) {
          this.horaInicioTexto.set(newStartTime);
        }
      });

    this.form.controls.horaFim.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((newEndTime) => {
        if (!newEndTime || TIME_24H_RE.test(newEndTime)) {
          this.horaFimTexto.set(newEndTime);
        }
      });
  }

  ngOnInit(): void {
    this.carregarOrganizadores();
  }

  hasUnsavedChanges(): boolean {
    return !this.data.readOnly && !this.submitting() && this.form.dirty;
  }

  carregarOrganizadores(): void {
    this.loadingOrganizadores.set(true);
    this.organizadoresError.set(null);

    this.http
      .get<OrganizadorDto[]>(`${environment.apiUrl}/organizadores/opcoes`)
      .subscribe({
        next: (lista) => {
          this.organizadores.set(lista ?? []);
          this.loadingOrganizadores.set(false);
          if (
            this.data.mode === 'create' &&
            !this.form.controls.id_organizador.value
          ) {
            const defaultId = pickDefaultOrganizadorId(lista ?? []);
            if (defaultId) {
              this.form.controls.id_organizador.setValue(defaultId, {
                emitEvent: false,
              });
              if (!this.form.dirty) {
                this.form.markAsPristine();
              }
            }
          }
        },
        error: () => {
          this.loadingOrganizadores.set(false);
          this.organizadoresError.set(
            'Não foi possível carregar os organizadores.',
          );
        },
      });
  }

  onEndDateUserInput(): void {
    this.endDateEditedManually = Boolean(this.form.controls.dataFim.value);
  }

  onDataTextoInput(campo: 'dataInicio' | 'dataFim', event: Event): void {
    const input = event.target as HTMLInputElement;
    const mascarado = aplicarMascaraDataBr(input.value);
    input.value = mascarado;

    const textoSignal =
      campo === 'dataInicio' ? this.dataInicioTexto : this.dataFimTexto;
    textoSignal.set(mascarado);

    const control = this.form.controls[campo];
    control.markAsDirty();
    if (!mascarado) {
      control.setValue('');
    } else {
      const iso = dataBrParaIso(mascarado);
      control.setValue(iso ?? mascarado);
    }

    if (campo === 'dataFim') {
      this.onEndDateUserInput();
    }
  }

  onHoraTextoInput(campo: 'horaInicio' | 'horaFim', event: Event): void {
    const input = event.target as HTMLInputElement;
    const mascarado = aplicarMascaraHora24(input.value);
    input.value = mascarado;

    const textoSignal =
      campo === 'horaInicio' ? this.horaInicioTexto : this.horaFimTexto;
    textoSignal.set(mascarado);

    const control = this.form.controls[campo];
    control.markAsDirty();
    control.setValue(mascarado);
  }

  onCampoBlur(
    campo: 'dataInicio' | 'horaInicio' | 'dataFim' | 'horaFim',
  ): void {
    this.form.controls[campo].markAsTouched();
  }

  abrirCalendarioNativo(picker: HTMLInputElement): void {
    try {
      const pickerConShow = picker as HTMLInputElement & {
        showPicker?: () => void;
      };
      if (typeof pickerConShow.showPicker === 'function') {
        pickerConShow.showPicker();
        return;
      }
    } catch {
      // Fallback para ambientes onde showPicker não é suportado
    }
    picker.focus();
    picker.click();
  }

  onPickerDateChange(campo: 'dataInicio' | 'dataFim', event: Event): void {
    const iso = (event.target as HTMLInputElement).value;
    const control = this.form.controls[campo];
    control.setValue(iso);
    control.markAsDirty();
    control.markAsTouched();
    if (campo === 'dataFim') {
      this.onEndDateUserInput();
    }
  }

  aplicarDuracaoHoras(horas: number): void {
    const start = combineLocalDateTime(
      this.form.controls.dataInicio.value,
      this.form.controls.horaInicio.value,
    );
    if (!start) {
      return;
    }
    const end = new Date(start.getTime() + horas * 3_600_000);
    const split = splitLocalDateTime(end);
    this.form.patchValue({
      dataFim: split.date,
      horaFim: split.time,
    });
    this.form.controls.dataFim.markAsDirty();
    this.form.controls.horaFim.markAsDirty();
    this.endDateEditedManually = split.date !== this.form.controls.dataInicio.value;
  }

  getFieldError(
    controlName: keyof EventoFormModalComponent['form']['controls'],
  ): string | null {
    const control = this.form.controls[controlName];
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('serverError')) {
      return String(control.getError('serverError'));
    }
    if (control.hasError('required')) {
      return 'Campo obrigatório.';
    }
    if (control.hasError('dataInvalida')) {
      return 'Informe uma data válida (dd/mm/aaaa).';
    }
    if (control.hasError('horaInvalida')) {
      return 'Informe um horário válido (00:00 a 23:59).';
    }
    if (control.hasError('min')) {
      return 'Informe um valor igual ou maior que zero.';
    }
    return null;
  }

  focusField(controlName: string): void {
    const host = this.elementRef.nativeElement;
    const target = host.querySelector<HTMLElement>(
      `[data-testid="input-${controlName}"]`,
    );
    if (!target) {
      return;
    }
    const container =
      target.closest<HTMLElement>('[data-field-group], fieldset') ?? target;
    focusElementWithAttention(target, container);
  }

  onSubmit(): void {
    if (this.data.readOnly || this.submitting()) {
      return;
    }
    this.bannerError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.submitAttempted.set(true);
      this.validationTick.update((n) => n + 1);
      const firstSummary = this.invalidFieldSummaries()[0];
      if (firstSummary) {
        this.focusField(firstSummary.key);
      } else if (this.form.hasError('terminoAnteriorInicio')) {
        this.focusField('horaFim');
      } else {
        focusFirstInvalidControl(this.elementRef.nativeElement);
      }
      return;
    }
    this.submitAttempted.set(false);

    const raw = this.form.getRawValue();
    const inicio = combineLocalDateTime(raw.dataInicio, raw.horaInicio);
    const fim = combineLocalDateTime(raw.dataFim, raw.horaFim);
    if (!inicio || !fim) {
      return;
    }

    const payload: Record<string, unknown> = {
      id_organizador: raw.id_organizador,
      titulo: raw.titulo.trim(),
      descricao: raw.descricao.trim(),
      antecedencia_emissao_hora: Number(raw.antecedencia_emissao_hora),
      tempo_tolerancia: Number(raw.tempo_tolerancia),
      data_horario_inicio: inicio.toISOString(),
      data_horario_fim: fim.toISOString(),
    };

    if (this.data.mode === 'edit' && this.data.initialData?.version !== undefined) {
      payload['version'] = this.data.initialData.version;
    }

    this.submitting.set(true);
    const request$ =
      this.data.mode === 'create'
        ? this.data.service.create(payload)
        : this.data.service.update(this.data.initialData!.id, payload);

    request$.subscribe({
      next: (saved) => {
        this.submitting.set(false);
        this.form.markAsPristine();
        this.dialogRef.close(saved ?? true);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        const result = this.errorHandler.applyToForm(this.form, err);
        this.validationTick.update((n) => n + 1);
        if (result.bannerMessage) {
          this.bannerError.set(result.bannerMessage);
        }
        if (result.level === 'field') {
          focusFirstInvalidControl(this.elementRef.nativeElement);
        }
      },
    });
  }

  onClose(): void {
    if (!this.hasUnsavedChanges()) {
      this.dialogRef.close(undefined);
      return;
    }
    this.dialogService
      .confirm({
        title: 'Descartar alterações?',
        message:
          'Você tem dados preenchidos que não foram salvos. Deseja realmente sair?',
        confirmText: 'Sair sem salvar',
        cancelText: 'Continuar editando',
        variant: 'destructive',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.dialogRef.close(undefined);
        }
      });
  }
}
