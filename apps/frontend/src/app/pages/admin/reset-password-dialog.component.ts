import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  senhaForteValidator,
  senhasIguaisValidator,
} from '../../core/validators/senha.validator';
import type { UsuarioResumo } from './usuarios-api.service';

export interface ResetPasswordDialogData {
  usuario: UsuarioResumo;
}

export interface ResetPasswordDialogResult {
  novaSenha: string;
  confirmarNovaSenha: string;
}

@Component({
  selector: 'app-reset-password-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reset-password-dialog.component.html',
  styleUrl: './reset-password-dialog.component.scss',
})
export class ResetPasswordDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(
    DialogRef<ResetPasswordDialogResult | null>,
  );
  readonly data = inject<ResetPasswordDialogData>(DIALOG_DATA);
  readonly mostrarNovaSenha = signal(false);
  readonly mostrarConfirmacao = signal(false);

  readonly resetForm = this.fb.nonNullable.group(
    {
      novaSenha: ['', [Validators.required, senhaForteValidator]],
      confirmarNovaSenha: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('novaSenha', 'confirmarNovaSenha') },
  );

  enviar(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.dialogRef.close(this.resetForm.getRawValue());
  }

  cancelar(): void {
    this.dialogRef.close(null);
  }
}
