import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';
import { ToastService } from '../../shared/components/ui/toast.service';

function senhasCoincidem(control: AbstractControl): ValidationErrors | null {
  const novaSenha = control.get('novaSenha')?.value;
  const confirmarNovaSenha = control.get('confirmarNovaSenha')?.value;

  if (!confirmarNovaSenha) {
    return null;
  }

  return novaSenha === confirmarNovaSenha ? null : { senhasDiferentes: true };
}

@Component({
  selector: 'app-change-password-first-access',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './change-password-first-access.component.html',
  styleUrl: './change-password-first-access.component.scss',
})
export class ChangePasswordFirstAccessComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  readonly isLoading = signal(false);
  readonly errorMsg = signal('');

  readonly changePasswordForm = this.fb.nonNullable.group(
    {
      novaSenha: ['', [Validators.required, Validators.minLength(8)]],
      confirmarNovaSenha: ['', Validators.required],
    },
    { validators: senhasCoincidem },
  );

  onChangePassword(): void {
    if (this.changePasswordForm.invalid || this.isLoading()) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    const novaSenha = this.changePasswordForm.controls.novaSenha.value;
    this.authService.changePasswordFirstAccess(novaSenha).subscribe({
      next: (response) => {
        this.toastService.success(response.message);
        this.authService.logout();
      },
      error: (error: unknown) => {
        this.errorMsg.set(parseAuthError(error));
        this.isLoading.set(false);
      },
    });
  }
}