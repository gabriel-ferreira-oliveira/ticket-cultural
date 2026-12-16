import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
import {
  ABRANGENCIAS_BLOQUEIO,
  MOTIVOS_BLOQUEIO,
} from '@repo/utils';
import type {
  AbrangenciaBloqueio,
  BloqueioDto,
  MotivoBloqueio,
} from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../shared/components/ui/dialog/unsaved-changes';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { focusFirstInvalidControl } from '../../shared/utils/form-focus.util';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { formatarEtiquetaEvento, type EventoResumo } from './eventos.service';

export interface AssentoResumo {
  id: string;
  identificacao: string;
}

export interface BloqueioFormModalData {
  mode: 'create' | 'edit';
  assentos?: AssentoResumo[];
  bloqueio?: BloqueioDto;
  identificacao?: string;
  eventos: EventoResumo[];
  eventoIdSelecionado?: string;
  travarEvento?: boolean;
  travarGlobal?: boolean;
  eventoSelecionado?: EventoResumo | null;
}

function escopoValido(group: AbstractControl): ValidationErrors | null {
  const motivo = group.get('motivo')?.value;
  const abrangencia = group.get('abrangencia')?.value;
  const eventoId = group.get('eventoId')?.value;
  if (abrangencia === 'EVENTO' && !eventoId) {
    return { eventoObrigatorio: true };
  }
  if (abrangencia === 'TODOS' && motivo === 'RESERVA') {
    return { reservaExigeEvento: true };
  }
  return null;
}

@Component({
  selector: 'app-bloqueio-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent],
  templateUrl: './bloqueio-form-modal.component.html',
  styleUrl: './bloqueio-form-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BloqueioFormModalComponent implements UnsavedChangesAware {
  readonly data = inject<BloqueioFormModalData>(UI_DIALOG_DATA);
  private readonly dialogRef = inject<UiCdkDialogRef<boolean>>(UiCdkDialogRef);
  private readonly dialogService = inject(UiDialogService);
  private readonly assentosService = inject(AssentosService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly motivos = MOTIVOS_BLOQUEIO;
  readonly abrangencias = ABRANGENCIAS_BLOQUEIO;
  readonly travarEvento = Boolean(this.data.travarEvento && this.data.eventoIdSelecionado);
  readonly travarGlobal = Boolean(this.data.travarGlobal && !this.travarEvento);
  readonly form = new FormGroup(
    {
      motivo: new FormControl<MotivoBloqueio>(
        this.travarGlobal
          ? 'MANUTENCAO'
          : (this.data.bloqueio?.motivo ?? (this.travarEvento ? 'RESERVA' : 'MANUTENCAO')),
        { nonNullable: true, validators: [Validators.required] },
      ),
      abrangencia: new FormControl<AbrangenciaBloqueio>(
        this.travarGlobal
          ? 'TODOS'
          : this.travarEvento
            ? 'EVENTO'
            : (this.data.bloqueio?.abrangencia ??
              (this.data.eventoIdSelecionado ? 'EVENTO' : 'TODOS')),
        { nonNullable: true, validators: [Validators.required] },
      ),
      eventoId: new FormControl(
        this.travarGlobal
          ? ''
          : (this.data.bloqueio?.eventoId ??
            this.data.eventoIdSelecionado ??
            ''),
        { nonNullable: true },
      ),
      observacao: new FormControl(this.data.bloqueio?.observacao ?? '', {
        nonNullable: true,
        validators: [Validators.maxLength(200)],
      }),
    },
    { validators: [escopoValido] },
  );
  readonly submitting = signal(false);
  readonly erro = signal<string | null>(null);
  private readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });
  private readonly valores = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly editando = computed(() => this.data.mode === 'edit');
  readonly titulo = computed(() =>
    this.editando() ? 'Editar bloqueio' : 'Bloquear assentos',
  );
  readonly subtitulo = computed(() =>
    this.editando()
      ? `Assento ${this.data.identificacao ?? ''} · Teatro Municipal`
      : 'Selecione o motivo, a abrangência e o evento quando necessário',
  );
  readonly assentos = computed(() => this.data.assentos ?? []);
  readonly motivo = computed(() => this.valores().motivo);
  readonly abrangencia = computed(() => this.valores().abrangencia);
  readonly eventoId = computed(() => this.valores().eventoId);
  readonly observacao = computed(() => this.valores().observacao);
  readonly eventosDisponiveis = computed<EventoResumo[]>(() => {
    const eventos = this.data.eventos;
    const atual = this.eventoId();
    if (!atual || eventos.some((evento) => evento.id === atual)) {
      return eventos;
    }
    if (this.data.eventoSelecionado && this.data.eventoSelecionado.id === atual) {
      return [this.data.eventoSelecionado, ...eventos];
    }
    return [
      {
        id: atual,
        nome: this.data.bloqueio
          ? 'Evento atual (não integrado)'
          : 'Evento selecionado',
        inicio: '',
      },
      ...eventos,
    ];
  });
  readonly etiquetaEventoTravado = computed(() => {
    const atual = this.eventoId();
    const encontrado =
      this.data.eventoSelecionado?.id === atual
        ? this.data.eventoSelecionado
        : this.eventosDisponiveis().find((evento) => evento.id === atual);
    return encontrado ? formatarEtiquetaEvento(encontrado) : 'Evento selecionado';
  });
  readonly semEventos = computed(() => this.data.eventos.length === 0);
  readonly podeSalvar = computed(
    () => this.status() !== 'INVALID' && !this.submitting(),
  );

  formatarEvento(evento: EventoResumo): string {
    return formatarEtiquetaEvento(evento);
  }

  constructor() {
    this.form.controls.abrangencia.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((abrangencia) => {
        if (abrangencia === 'TODOS') {
          this.form.controls.eventoId.setValue('');
        }
      });
  }

  descricaoMotivo(motivo: MotivoBloqueio): string {
    return motivo === 'MANUTENCAO'
      ? 'Assento indisponível por reparo ou conservação'
      : 'Assento separado fora da emissão ao público. Vale só para um evento.';
  }

  descricaoAbrangencia(abrangencia: AbrangenciaBloqueio): string {
    return abrangencia === 'TODOS'
      ? 'Vale até o desbloqueio'
      : 'Só para um evento futuro cadastrado';
  }

  salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      const preferred = this.form.hasError('eventoObrigatorio')
        ? 'select[formControlName="eventoId"]'
        : undefined;
      focusFirstInvalidControl(this.elementRef.nativeElement, preferred);
      return;
    }

    this.submitting.set(true);
    this.erro.set(null);
    const valores = this.form.getRawValue();
    const eventoId =
      valores.abrangencia === 'EVENTO' ? valores.eventoId : null;
    const observacao = valores.observacao.trim() || null;

    if (this.editando() && this.data.bloqueio) {
      this.assentosService
        .editarBloqueio(this.data.bloqueio.id, {
          motivo: valores.motivo,
          abrangencia: valores.abrangencia,
          eventoId,
          observacao,
          version: this.data.bloqueio.version,
        })
        .subscribe({
          next: () => {
            this.toastService.success('Bloqueio atualizado.');
            this.dialogRef.close(true);
          },
          error: (error: unknown) => this.falhar(error),
        });
      return;
    }

    this.assentosService
      .bloquear({
        assentoIds: this.assentos().map((assento) => assento.id),
        motivo: valores.motivo,
        abrangencia: valores.abrangencia,
        eventoId,
        observacao,
      })
      .subscribe({
        next: () => {
          this.toastService.success('Bloqueio criado.');
          this.dialogRef.close(true);
        },
        error: (error: unknown) => this.falhar(error),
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

  private falhar(error: unknown): void {
    this.erro.set(this.errorHandler.classifyError(error).message);
    this.submitting.set(false);
  }
}
