import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
      <div class="w-full max-w-md bg-surface border border-border rounded-xl shadow-card p-8">
        <h2 class="text-3xl font-bold mb-2 text-center font-serif text-foreground">
          Criar Conta
        </h2>
        <p class="text-muted-foreground text-center mb-8">Preencha os dados para se cadastrar</p>

        <div *ngIf="successMsg()" class="bg-brand-50 border border-brand-200 text-brand-800 px-4 py-4 rounded-xl text-center mb-6">
          <p class="font-medium mb-2">{{ successMsg() }}</p>
          <p class="text-sm">Por favor, aguarde o administrador ativar sua conta para poder realizar o login.</p>
          <button routerLink="/login" class="mt-4 inline-block px-4 py-2 bg-brand-100 hover:bg-brand-200 text-brand-800 rounded-lg transition-colors">Voltar para o Login</button>
        </div>

        <form *ngIf="!successMsg()" [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-foreground mb-1">Nome Completo</label>
            <input 
              type="text" 
              formControlName="nome"
              class="w-full px-4 py-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent transition-colors outline-none text-foreground placeholder:text-muted-foreground"
              placeholder="João da Silva"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">E-mail</label>
            <input 
              type="email" 
              formControlName="email"
              class="w-full px-4 py-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent transition-colors outline-none text-foreground placeholder:text-muted-foreground"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">Senha</label>
            <input 
              type="password" 
              formControlName="password"
              class="w-full px-4 py-3 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent transition-colors outline-none text-foreground placeholder:text-muted-foreground"
              placeholder="Min. 6 caracteres"
            />
          </div>

          <div *ngIf="errorMsg()" class="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg text-sm">
            {{ errorMsg() }}
          </div>

          <button 
            type="submit" 
            [disabled]="registerForm.invalid || isLoading()"
            class="w-full py-3 px-4 mt-2 bg-primary hover:bg-primary-hover text-primary-foreground rounded-lg font-medium shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center">
            <span *ngIf="isLoading()" class="mr-2">
              <svg class="animate-spin h-5 w-5 text-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            </span>
            {{ isLoading() ? 'Criando conta...' : 'Cadastrar' }}
          </button>
        </form>

        <p *ngIf="!successMsg()" class="mt-8 text-center text-sm text-muted-foreground">
          Já tem uma conta? 
          <a routerLink="/login" class="text-primary hover:text-primary-hover font-medium transition-colors">Faça login</a>
        </p>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  registerForm = this.fb.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  isLoading = signal(false);
  errorMsg = signal('');
  successMsg = signal('');

  onSubmit() {
    if (this.registerForm.valid) {
      this.isLoading.set(true);
      this.errorMsg.set('');
      
      const { nome, email, password } = this.registerForm.value;
      
      this.authService.register({ nome, email, senha: password }).subscribe({
        next: () => {
          this.successMsg.set('Cadastro realizado com sucesso!');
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
