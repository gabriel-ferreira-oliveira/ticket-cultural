import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';

@Component({
  selector: 'app-verify-recovery-code',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './verify-recovery-code.component.html',
  styleUrl: './verify-recovery-code.component.scss',
})
export class VerifyRecoveryCodeComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isLoading = signal(false);
  readonly errorMsg = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    codigo: [
      '',
      [Validators.required, Validators.pattern(/^\d{6}$/)],
    ],
  });

  constructor() {
    const email: unknown = history.state?.emailRecuperacao;
    if (typeof email === 'string') {
      this.form.controls.email.setValue(email);
    }
  }

  enviar(): void {
    if (this.form.invalid || this.isLoading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    const { email, codigo } = this.form.getRawValue();
    this.authService.verifyRecoveryCode(email, codigo).subscribe({
      next: () => {
        this.isLoading.set(false);
        void this.router.navigate(['/reset-password'], {
          state: { emailRecuperacao: email, codigoRecuperacao: codigo },
        });
      },
      error: (erro) => {
        this.errorMsg.set(parseAuthError(erro));
        this.isLoading.set(false);
      },
    });
  }

  reenviar(): void {
    void this.router.navigate(['/forgot-password'], {
      state: { emailRecuperacao: this.form.controls.email.value },
    });
  }
}
