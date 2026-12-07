import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import type { BloqueioDto } from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../../shared/components/ui/dialog/ui-dialog.types';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';

export interface DesbloqueioModalData {
  bloqueio: BloqueioDto;
  identificacao: string;
  eventoNome: string;
}

@Component({
  selector: 'app-desbloqueio-modal',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './desbloqueio-modal.component.html',
  styleUrl: './desbloqueio-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesbloqueioModalComponent {
  readonly data = inject<DesbloqueioModalData>(UI_DIALOG_DATA);
  private readonly dialogRef = inject<UiCdkDialogRef<boolean>>(UiCdkDialogRef);
  private readonly assentosService = inject(AssentosService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);

  readonly submitting = signal(false);
  readonly erro = signal<string | null>(null);
  readonly motivoLabel = computed(() =>
    this.data.bloqueio.motivo === 'MANUTENCAO' ? 'Manutenção' : 'Reserva',
  );
  readonly abrangenciaLabel = computed(() =>
    this.data.bloqueio.abrangencia === 'TODOS'
      ? 'Todos os eventos'
      : 'Evento específico',
  );

  confirmar(): void {
    this.submitting.set(true);
    this.erro.set(null);
    this.assentosService
      .desbloquear({ bloqueioIds: [this.data.bloqueio.id] })
      .subscribe({
        next: () => {
          this.toastService.success('Assento desbloqueado.');
          this.dialogRef.close(true);
        },
        error: (error: unknown) => {
          this.erro.set(this.errorHandler.classifyError(error).message);
          this.submitting.set(false);
        },
      });
  }

  onClose(): void {
    this.dialogRef.close(false);
  }
}
