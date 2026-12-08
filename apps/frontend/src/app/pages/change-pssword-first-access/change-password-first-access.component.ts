import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';
import {
  senhaForteValidator,
  senhasIguaisValidator,
} from '../../core/validators/senha.validator';
import { ToastService } from '../../shared/components/ui/toast.service';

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
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly isLoading = signal(false);
  readonly errorMsg = signal('');
  readonly mostrarNovaSenha = signal(false);
  readonly mostrarConfirmacao = signal(false);

  readonly changePasswordForm = this.fb.nonNullable.group(
    {
      novaSenha: ['', [Validators.required, senhaForteValidator]],
      confirmarNovaSenha: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('novaSenha', 'confirmarNovaSenha') },
  );

  onChangePassword(): void {
    if (this.changePasswordForm.invalid || this.isLoading()) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    const novaSenha = this.changePasswordForm.controls.novaSenha.value;
    const confirmarNovaSenha =
      this.changePasswordForm.controls.confirmarNovaSenha.value;
    this.authService
      .changePasswordFirstAccess(novaSenha, confirmarNovaSenha)
      .subscribe({
        next: (response) => {
          if (!this.authService.applyAccessToken(response.access_token)) {
            this.errorMsg.set(
              'Não foi possível concluir a troca de senha. Faça login novamente.',
            );
            this.isLoading.set(false);
            return;
          }

          this.toastService.success(response.message);
          this.authService.loadRoles().subscribe({
            next: () => {
              this.isLoading.set(false);
              void this.router.navigate(['/']);
            },
            error: () => this.authService.logout(),
          });
        },
        error: (error: unknown) => {
          this.errorMsg.set(parseAuthError(error));
          this.isLoading.set(false);
        },
      });
  }
}