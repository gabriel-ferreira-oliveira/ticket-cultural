import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';
import { TicketCulturalLogoComponent } from '../../shared/components/brand/ticket-cultural-logo/ticket-cultural-logo.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { InputComponent } from '../../shared/components/ui/input.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TicketCulturalLogoComponent,
    InputComponent,
    ButtonComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  readonly isLoading = signal(false);
  readonly errorMsg = signal('');
  readonly camposObrigatorios = signal('');

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.camposObrigatorios.set('Preencha todos os campos obrigatórios');
      this.loginForm.markAllAsTouched();
      return;
    }

    this.camposObrigatorios.set('');
    this.isLoading.set(true);
    this.errorMsg.set('');

    const { email, password } = this.loginForm.value;

    this.authService.login({ email, senha: password }).subscribe({
      next: ({ exigeAlteracaoSenha }) => {
        this.router.navigate([
          exigeAlteracaoSenha ? '/change-password-first-access' : '/',
        ]);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(parseAuthError(err));
        this.isLoading.set(false);
      },
    });
  }
}
