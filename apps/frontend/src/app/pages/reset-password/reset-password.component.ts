import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';
import {
  senhaForteValidator,
  senhasIguaisValidator,
} from '../../core/validators/senha.validator';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  email = '';
  codigo = '';
  readonly isLoading = signal(false);
  readonly errorMsg = signal('');
  readonly successMsg = signal('');
  readonly dadosInvalidos = signal(false);
  readonly mostrarNovaSenha = signal(false);
  readonly mostrarConfirmacao = signal(false);

  readonly resetForm = this.fb.group(
    {
      newPassword: ['', [Validators.required, senhaForteValidator]],
      confirmarNovaSenha: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('newPassword', 'confirmarNovaSenha') },
  );

  constructor() {
    const email: unknown = history.state?.emailRecuperacao;
    const codigo: unknown = history.state?.codigoRecuperacao;

    if (typeof email === 'string' && typeof codigo === 'string') {
      this.email = email;
      this.codigo = codigo;
    } else {
      this.dadosInvalidos.set(true);
    }
  }

  onSubmit(): void {
    if (this.dadosInvalidos() || this.resetForm.invalid || !this.email || !this.codigo) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    const { newPassword, confirmarNovaSenha } = this.resetForm.value;

    this.authService
      .resetPassword({
        email: this.email,
        codigo: this.codigo,
        novaSenha: newPassword as string,
        confirmarNovaSenha: confirmarNovaSenha as string,
      })
      .subscribe({
        next: (res) => {
          this.successMsg.set(res.message);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMsg.set(parseAuthError(err));
          this.isLoading.set(false);
        },
      });
  }
}
