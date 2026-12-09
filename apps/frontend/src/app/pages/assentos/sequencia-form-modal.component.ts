import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { TIPOS_ASSENTO } from '@repo/utils';
import type {
  PreviaSequenciaResposta,
  TipoAssento,
} from '@repo/utils';
import { UiCdkDialogRef } from '../../shared/components/ui/dialog/ui-dialog.types';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../shared/components/ui/dialog/unsaved-changes';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { InputComponent } from '../../shared/components/ui/input.component';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';

function faixaValida(group: AbstractControl): ValidationErrors | null {
  const inicio = group.get('inicio')?.value;
  const fim = group.get('fim')?.value;
  if (typeof inicio !== 'number' || typeof fim !== 'number') {
    return null;
  }
  return inicio > fim ? { faixaInvalida: true } : null;
}

@Component({
  selector: 'app-sequencia-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, InputComponent],
  templateUrl: './sequencia-form-modal.component.html',
  styleUrl: './sequencia-form-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SequenciaFormModalComponent implements UnsavedChangesAware {
  private readonly dialogRef = inject<UiCdkDialogRef<boolean>>(UiCdkDialogRef);
  private readonly dialogService = inject(UiDialogService);
  private readonly assentosService = inject(AssentosService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tipos = TIPOS_ASSENTO;
  readonly form = new FormGroup(
    {
      prefixo: new FormControl('A', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^[A-K]$/i)],
      }),
      inicio: new FormControl(1, {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.min(1),
          Validators.max(39),
        ],
      }),
      fim: new FormControl(10, {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.min(1),
          Validators.max(39),
        ],
      }),
      tipo: new FormControl<TipoAssento>('SIMPLES', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      preferencial: new FormControl(false, { nonNullable: true }),
    },
    { validators: [faixaValida] },
  );
  readonly previa = signal<PreviaSequenciaResposta | null>(null);
  readonly erro = signal<string | null>(null);
  readonly validando = signal(false);
  readonly submitting = signal(false);
  private readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  readonly conflitos = computed(() => this.previa()?.conflitos ?? []);
  readonly podeSalvar = computed(
    () =>
      this.previa() !== null &&
      this.conflitos().length === 0 &&
      !this.submitting() &&
      this.status() !== 'INVALID',
  );

  constructor() {
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.previa.set(null);
        this.erro.set(null);
      });
  }

  previsualizar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erro.set(
        this.form.hasError('faixaInvalida')
          ? 'O início não pode ser maior que o fim.'
          : 'Preencha os campos obrigatórios da sequência.',
      );
      return;
    }

    this.validando.set(true);
    this.erro.set(null);
    this.assentosService
      .previsualizarSequencia(this.form.getRawValue())
      .subscribe({
        next: (previa) => {
          this.previa.set(previa);
          this.validando.set(false);
        },
        error: (error: unknown) => {
          this.erro.set(this.errorHandler.classifyError(error).message);
          this.validando.set(false);
        },
      });
  }

  salvar(): void {
    if (!this.podeSalvar()) {
      return;
    }

    this.submitting.set(true);
    this.erro.set(null);
    this.assentosService
      .criarSequencia(this.form.getRawValue())
      .subscribe({
        next: (assentos) => {
          this.toastService.success(
            `${assentos.length} assento(s) cadastrado(s) em sequência.`,
          );
          this.dialogRef.close(true);
        },
        error: (error: unknown) => {
          this.erro.set(this.errorHandler.classifyError(error).message);
          this.submitting.set(false);
          this.previa.set(null);
        },
      });
  }

  hasUnsavedChanges(): boolean {
    return !this.submitting() && this.form.dirty;
  }

  onClose(): void {
    if (!this.hasUnsavedChanges()) {
      this.dialogRef.close(false);
      return;
    }
    this.dialogService.confirmDiscardChanges().subscribe((confirmed) => {
      if (confirmed) {
        this.dialogRef.close(false);
      }
    });
  }
}
