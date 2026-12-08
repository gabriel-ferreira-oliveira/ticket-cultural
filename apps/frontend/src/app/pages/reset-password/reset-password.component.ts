import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
  template: `
    <div class="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
      <div class="w-full max-w-md bg-surface border border-border rounded-xl shadow-card p-8">
        <h2 class="text-3xl font-bold mb-2 text-center font-serif text-foreground">
          Nova Senha
        </h2>
        <p class="text-muted-foreground text-center mb-8">Defina sua nova senha de acesso</p>

        <div *ngIf="invalidToken()" class="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-4 rounded-xl text-center mb-6">
          <p class="font-medium">Link inválido ou expirado.</p>
          <button routerLink="/forgot-password" class="mt-4 inline-block px-4 py-2 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors">Solicitar novo link</button>
        </div>

        <div *ngIf="successMsg()" class="bg-brand-50 border border-brand-200 text-brand-800 px-4 py-4 rounded-xl text-center mb-6">
          <p class="font-medium">{{ successMsg() }}</p>
          <button routerLink="/login" class="mt-4 inline-block px-4 py-2 bg-brand-100 hover:bg-brand-200 text-brand-800 rounded-lg transition-colors">Fazer Login</button>
        </div>

        <form *ngIf="!invalidToken() && !successMsg()" [formGroup]="resetForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-foreground mb-1">Nova Senha</label>
            <input 
              type="password" 
              formControlName="newPassword"
              class="w-full px-4 py-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent transition-colors outline-none text-foreground placeholder:text-muted-foreground"
              placeholder="••••••••"
            />
            <p class="mt-1 text-xs text-muted-foreground">
              Mínimo de 8 caracteres, com maiúscula, minúscula, número e caractere especial.
            </p>
            <p
              *ngIf="resetForm.controls.newPassword.touched && resetForm.controls.newPassword.getError('senhaFraca') as faltantes"
              class="mt-1 text-sm text-destructive"
            >
              A senha deve conter {{ faltantes.join(', ') }}.
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">Confirme a Nova Senha</label>
            <input 
              type="password" 
              formControlName="confirmarNovaSenha"
              class="w-full px-4 py-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent transition-colors outline-none text-foreground placeholder:text-muted-foreground"
              placeholder="••••••••"
            />
            <p
              *ngIf="resetForm.controls.confirmarNovaSenha.touched && resetForm.hasError('senhasDiferentes')"
              class="mt-1 text-sm text-destructive"
            >
              As senhas informadas não coincidem.
            </p>
          </div>

          <div *ngIf="errorMsg()" class="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm">
            {{ errorMsg() }}
          </div>

          <button 
            type="submit" 
            [disabled]="resetForm.invalid || isLoading()"
            class="w-full py-3 px-4 bg-primary hover:bg-primary-hover text-primary-foreground rounded-lg font-medium shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center">
            <span *ngIf="isLoading()" class="mr-2">
              <svg class="animate-spin h-5 w-5 text-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            </span>
            {{ isLoading() ? 'Salvando...' : 'Salvar Nova Senha' }}
          </button>
        </form>
      </div>
    </div>
  `
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  resetForm = this.fb.group(
    {
      newPassword: ['', [Validators.required, senhaForteValidator]],
      confirmarNovaSenha: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('newPassword', 'confirmarNovaSenha') },
  );

  token = '';
  isLoading = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  invalidToken = signal(false);

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!this.token) {
      this.invalidToken.set(true);
    }
  }

  onSubmit() {
    if (this.resetForm.valid && this.token) {
      this.isLoading.set(true);
      this.errorMsg.set('');
      
      const { newPassword, confirmarNovaSenha } = this.resetForm.value;
      
      this.authService.resetPassword({
        token: this.token,
        newPassword,
        confirmarNovaSenha,
      }).subscribe({
        next: (res) => {
          this.successMsg.set(res.message);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMsg.set(parseAuthError(err));
          this.isLoading.set(false);
        }
      });
    }
  }
}
