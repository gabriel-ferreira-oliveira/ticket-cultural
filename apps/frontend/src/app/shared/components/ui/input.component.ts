import {
  AfterViewInit,
  Component,
  DestroyRef,
  Injector,
  OnChanges,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  NgControl,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import {
  abrirCalendarioNativo,
  aplicarMascaraDataBr,
  aplicarMascaraDataHoraBr,
  dataBrParaIso,
  dataHoraBrParaIsoLocal,
  isoDateTimeParaBr,
  isoParaDataBr,
  isValidIsoDate,
} from '../../utils/date-br.util';
import { cn } from '../../utils/cn.util';

@Component({
  selector: 'ui-input',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  templateUrl: './input.component.html',
  styleUrl: './input.component.scss',
})
export class InputComponent
  implements ControlValueAccessor, AfterViewInit, OnChanges
{
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private ngControl: NgControl | null = null;
  private controlSub: Subscription | null = null;

  id = input<string>(`ui-input-${Math.random().toString(36).substring(2, 9)}`);
  type = input<string>('text');
  step = input<string | number | null>(null);
  placeholder = input<string>('');
  label = input<string>('');
  error = input<string | null>(null);
  control = input<AbstractControl | null>(null);
  class = input<string>('');
  showPasswordToggle = input<boolean>(false);
  readonly mostrarSenha = signal(false);

  readonly ehDataOuHora = computed(
    () => this.type() === 'date' || this.type() === 'datetime-local',
  );

  readonly tipoEfetivo = computed(() => {
    if (this.type() === 'password' && this.mostrarSenha()) {
      return 'text';
    }
    if (this.ehDataOuHora()) {
      return 'text';
    }
    return this.type();
  });

  readonly placeholderEfetivo = computed(() => {
    if (this.placeholder()) {
      return this.placeholder();
    }
    if (this.type() === 'date') {
      return 'dd/mm/aaaa';
    }
    if (this.type() === 'datetime-local') {
      return 'dd/mm/aaaa HH:mm';
    }
    return '';
  });

  readonly maxLengthEfetivo = computed<number | null>(() => {
    if (this.type() === 'date') {
      return 10;
    }
    if (this.type() === 'datetime-local') {
      return 16;
    }
    return null;
  });

  readonly pickerIsoValue = signal('');

  alternarSenha(): void {
    this.mostrarSenha.update((valor) => !valor);
  }

  value = signal<string>('');
  disabled = signal<boolean>(false);
  private readonly controlError = signal<string | null>(null);

  readonly displayError = computed(() => this.error() || this.controlError());

  inputClasses = computed(() => {
    return cn(
      'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
      this.ehDataOuHora() ? 'tabular-nums' : '',
      this.type() === 'date' && !this.disabled() ? 'pr-9' : '',
      this.displayError()
        ? 'border-destructive focus-visible:ring-destructive'
        : '',
      this.class(),
    );
  });

  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.controlSub?.unsubscribe();
    });
  }

  ngAfterViewInit(): void {
    try {
      this.ngControl = this.injector.get(NgControl, null, {
        self: true,
        optional: true,
      });
    } catch {
      this.ngControl = null;
    }
    this.bindControlEvents();
  }

  ngOnChanges(): void {
    this.bindControlEvents();
  }

  private getActiveControl(): AbstractControl | null {
    return this.control() ?? this.ngControl?.control ?? null;
  }

  private bindControlEvents(): void {
    this.controlSub?.unsubscribe();
    const ctrl = this.getActiveControl();
    if (!ctrl) {
      this.controlError.set(null);
      return;
    }

    this.syncControlError(ctrl);
    this.controlSub = ctrl.events.subscribe(() => {
      this.syncControlError(ctrl);
    });
  }

  private syncControlError(ctrl: AbstractControl): void {
    const errors = ctrl.errors;
    if (!errors) {
      this.controlError.set(null);
      return;
    }

    if (typeof errors['serverError'] === 'string') {
      this.controlError.set(errors['serverError']);
      return;
    }

    if (!ctrl.touched && !ctrl.dirty) {
      this.controlError.set(null);
      return;
    }

    if (errors['required']) {
      this.controlError.set('Campo obrigatório');
      return;
    }
    if (errors['email']) {
      this.controlError.set('Informe um e-mail válido');
      return;
    }
    if (errors['dataInvalida']) {
      this.controlError.set('Informe uma data válida (dd/mm/aaaa)');
      return;
    }
    if (errors['horaInvalida']) {
      this.controlError.set('Informe um horário válido (00:00 a 23:59)');
      return;
    }
    if (errors['minlength']) {
      const reqLen = (errors['minlength'] as { requiredLength?: number })
        .requiredLength;
      this.controlError.set(`Mínimo de ${reqLen ?? 0} caracteres`);
      return;
    }
    if (errors['maxlength']) {
      const reqLen = (errors['maxlength'] as { requiredLength?: number })
        .requiredLength;
      this.controlError.set(`Máximo de ${reqLen ?? 0} caracteres`);
      return;
    }
    if (errors['min']) {
      const minVal = (errors['min'] as { min?: number }).min;
      this.controlError.set(`Valor mínimo permitido: ${minVal ?? 0}`);
      return;
    }
    if (errors['max']) {
      const maxVal = (errors['max'] as { max?: number }).max;
      this.controlError.set(`Valor máximo permitido: ${maxVal ?? 0}`);
      return;
    }

    this.controlError.set('Valor inválido');
  }

  onInputChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (this.type() === 'date') {
      const mascarado = aplicarMascaraDataBr(inputEl.value);
      inputEl.value = mascarado;
      this.value.set(mascarado);
      const iso = mascarado ? dataBrParaIso(mascarado) : '';
      this.pickerIsoValue.set(iso ?? '');
      this.onChange(iso ?? mascarado);
      return;
    }

    if (this.type() === 'datetime-local') {
      const mascarado = aplicarMascaraDataHoraBr(inputEl.value);
      inputEl.value = mascarado;
      this.value.set(mascarado);
      const isoLocal = mascarado ? dataHoraBrParaIsoLocal(mascarado) : '';
      this.onChange(isoLocal ?? mascarado);
      return;
    }

    const val = inputEl.value;
    this.value.set(val);
    this.onChange(val);
  }

  abrirCalendario(picker: HTMLInputElement): void {
    if (this.disabled()) {
      return;
    }
    abrirCalendarioNativo(picker);
  }

  onDatePickerChange(event: Event): void {
    const iso = (event.target as HTMLInputElement).value;
    if (iso && isValidIsoDate(iso)) {
      this.pickerIsoValue.set(iso);
      this.value.set(isoParaDataBr(iso));
      this.onChange(iso);
      this.handleBlur();
    } else if (!iso) {
      this.pickerIsoValue.set('');
      this.value.set('');
      this.onChange('');
      this.handleBlur();
    }
  }

  handleBlur(): void {
    this.onTouched();
    const ctrl = this.getActiveControl();
    if (ctrl) {
      this.syncControlError(ctrl);
    }
  }

  writeValue(val: string | number | null | undefined): void {
    const raw = val !== null && val !== undefined ? String(val) : '';
    if (this.type() === 'date') {
      if (!raw) {
        this.pickerIsoValue.set('');
        this.value.set('');
        return;
      }
      if (isValidIsoDate(raw)) {
        this.pickerIsoValue.set(raw);
        this.value.set(isoParaDataBr(raw));
      } else {
        this.pickerIsoValue.set('');
        this.value.set(raw);
      }
      return;
    }

    if (this.type() === 'datetime-local') {
      this.value.set(raw ? isoDateTimeParaBr(raw) : '');
      return;
    }

    this.value.set(raw);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
