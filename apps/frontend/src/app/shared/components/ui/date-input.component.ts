import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  abrirCalendarioNativo,
  aplicarMascaraDataBr,
  dataBrParaIso,
  isoParaDataBr,
  isValidIsoDate,
} from '../../utils/date-br.util';
import { cn } from '../../utils/cn.util';

@Component({
  selector: 'ui-date-input',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiDateInputComponent),
      multi: true,
    },
  ],
  templateUrl: './date-input.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiDateInputComponent implements ControlValueAccessor {
  readonly value = input<string | null | undefined>(undefined);
  readonly inputId = input<string>('');
  readonly inputTestId = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly placeholder = input<string>('dd/mm/aaaa');
  readonly max = input<string | null>(null);
  readonly min = input<string | null>(null);
  readonly disabled = input<boolean>(false);
  readonly invalid = input<boolean>(false);
  readonly inputClass = input<string>('');
  readonly showPickerButton = input<boolean>(true);

  readonly valueChange = output<string>();

  readonly displayValue = signal('');
  readonly isoValue = signal('');
  readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  readonly resolvedClasses = computed(() =>
    cn(
      'flex h-10 w-full rounded-lg border border-border bg-background px-2.5 py-2 text-sm tabular-nums text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
      !this.isDisabled() && this.showPickerButton() ? 'pr-9' : '',
      this.invalid() ? 'border-destructive focus-visible:ring-destructive' : '',
      this.inputClass(),
    ),
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      const externo = this.value();
      if (externo === undefined) {
        return;
      }
      this.sincronizarDeExterno(externo);
    });
  }

  onTextInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const mascarado = aplicarMascaraDataBr(input.value);
    input.value = mascarado;
    this.displayValue.set(mascarado);

    if (!mascarado) {
      this.isoValue.set('');
      this.onChange('');
      this.valueChange.emit('');
      return;
    }

    const iso = dataBrParaIso(mascarado);
    this.isoValue.set(iso ?? '');
    const canonico = iso ?? mascarado;
    this.onChange(canonico);
    this.valueChange.emit(canonico);
  }

  onBlur(): void {
    this.onTouched();
  }

  abrirPicker(picker: HTMLInputElement): void {
    if (this.isDisabled()) {
      return;
    }
    abrirCalendarioNativo(picker);
  }

  onPickerChange(event: Event): void {
    const iso = (event.target as HTMLInputElement).value;
    if (iso && isValidIsoDate(iso)) {
      this.isoValue.set(iso);
      this.displayValue.set(isoParaDataBr(iso));
      this.onChange(iso);
      this.onTouched();
      this.valueChange.emit(iso);
      return;
    }

    if (!iso) {
      this.isoValue.set('');
      this.displayValue.set('');
      this.onChange('');
      this.onTouched();
      this.valueChange.emit('');
    }
  }

  writeValue(val: string | null | undefined): void {
    this.sincronizarDeExterno(val);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private sincronizarDeExterno(val: string | null | undefined): void {
    if (!val) {
      this.isoValue.set('');
      this.displayValue.set('');
      return;
    }

    const texto = String(val);
    if (isValidIsoDate(texto)) {
      this.isoValue.set(texto);
      this.displayValue.set(isoParaDataBr(texto));
    } else {
      this.isoValue.set('');
    }
  }
}
