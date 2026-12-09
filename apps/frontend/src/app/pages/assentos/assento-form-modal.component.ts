import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { TIPOS_ASSENTO } from '@repo/utils';
import type {
  AssentoDetalheDto,
  TipoAssento,
} from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../shared/components/ui/dialog/unsaved-changes';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { InputComponent } from '../../shared/components/ui/input.component';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { focusFirstInvalidControl } from '../../shared/utils/form-focus.util';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';

export interface AssentoFormModalData {
  mode: 'create' | 'edit';
  assento?: AssentoDetalheDto;
  tipoInicial?: TipoAssento;
}

export interface AssentoFormModalResult {
  saved: boolean;
  continuar?: boolean;
  tipo?: TipoAssento;
}

const IDENTIFICACAO_REGEX = /^([A-K]|IMP)0*[1-9]\d*$/i;

@Component({
  selector: 'app-assento-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, InputComponent],
  templateUrl: './assento-form-modal.component.html',
  styleUrl: './assento-form-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssentoFormModalComponent implements UnsavedChangesAware {
  readonly data = inject<AssentoFormModalData>(UI_DIALOG_DATA);
  private readonly dialogRef =
    inject<UiCdkDialogRef<AssentoFormModalResult>>(UiCdkDialogRef);
  private readonly dialogService = inject(UiDialogService);
  private readonly assentosService = inject(AssentosService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly tipos = TIPOS_ASSENTO;
  readonly form = new FormGroup({
    identificacao: new FormControl(
      this.data.assento?.identificacao ?? '',
      {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(IDENTIFICACAO_REGEX),
        ],
      },
    ),
    tipo: new FormControl<TipoAssento>(
      this.data.assento?.tipo ?? this.data.tipoInicial ?? 'SIMPLES',
      { nonNullable: true, validators: [Validators.required] },
    ),
    preferencial: new FormControl(this.data.assento?.preferencial ?? false, {
      nonNullable: true,
    }),
  });
  readonly submitting = signal(false);
  readonly erro = signal<string | null>(null);
  private readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  readonly editando = computed(() => this.data.mode === 'edit');
  readonly identificacaoBloqueada = computed(
    () => this.editando() && (this.data.assento?.temIngresso ?? false),
  );
  readonly tipoBloqueado = computed(
    () => this.editando() && (this.data.assento?.temIngressoFuturo ?? false),
  );
  readonly titulo = computed(() =>
    this.editando() ? 'Editar assento' : 'Cadastrar assento',
  );
  readonly subtitulo = computed(() =>
    this.editando()
      ? `Assento ${this.data.assento?.identificacao ?? ''} · Teatro Municipal`
      : 'Informe a identificação única, o tipo e se o assento é preferencial',
  );
  readonly podeSalvar = computed(
    () => this.status() !== 'INVALID' && !this.submitting(),
  );

  constructor() {
    if (this.identificacaoBloqueada()) {
      this.form.controls.identificacao.disable();
    }
    if (this.tipoBloqueado()) {
      this.form.controls.tipo.disable();
    }
  }

  descricaoTipo(tipo: TipoAssento): string {
    switch (tipo) {
      case 'SIMPLES':
        return 'Acomoda uma pessoa';
      case 'DUPLO':
        return 'Mais largo, para pessoa obesa. Acomoda uma pessoa.';
      case 'CADEIRANTE':
        return 'Sem cadeira; tratado como assento para reserva e contagem.';
    }
  }

  rotuloTipo(tipo: TipoAssento): string {
    switch (tipo) {
      case 'SIMPLES':
        return 'Simples';
      case 'DUPLO':
        return 'Duplo';
      case 'CADEIRANTE':
        return 'Espaço para cadeirante';
    }
  }

  salvar(continuar = false): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      focusFirstInvalidControl(this.elementRef.nativeElement);
      return;
    }

    this.submitting.set(true);
    this.erro.set(null);
    const valores = this.form.getRawValue();

    const finalizar = (): void => {
      this.toastService.success(
        this.editando() ? 'Assento atualizado.' : 'Assento cadastrado.',
      );
      this.dialogRef.close({
        saved: true,
        continuar,
        tipo: valores.tipo,
      });
    };
    const falhar = (error: unknown): void => {
      this.erro.set(this.errorHandler.classifyError(error).message);
      this.submitting.set(false);
    };

    if (this.editando() && this.data.assento) {
      this.assentosService
        .alterar(this.data.assento.id, {
          identificacao: valores.identificacao.toUpperCase(),
          tipo: valores.tipo,
          preferencial: valores.preferencial,
          version: this.data.assento.version,
        })
        .subscribe({ next: finalizar, error: falhar });
      return;
    }

    this.assentosService
      .criar({
        identificacao: valores.identificacao.toUpperCase(),
        tipo: valores.tipo,
        preferencial: valores.preferencial,
      })
      .subscribe({ next: finalizar, error: falhar });
  }

  hasUnsavedChanges(): boolean {
    return !this.submitting() && this.form.dirty;
  }

  onClose(): void {
    if (!this.hasUnsavedChanges()) {
      this.dialogRef.close({ saved: false });
      return;
    }
    this.dialogService.confirmDiscardChanges().subscribe((confirmed) => {
      if (confirmed) {
        this.dialogRef.close({ saved: false });
      }
    });
  }
}
