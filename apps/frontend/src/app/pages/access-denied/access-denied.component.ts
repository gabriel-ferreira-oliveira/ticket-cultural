import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="flex min-h-96 items-center justify-center bg-background p-4">
      <section class="w-full max-w-lg rounded-lg border border-border bg-white p-8 shadow-md" role="alert">
        <h1 class="mb-6 text-2xl font-semibold">Atenção!</h1>
        <p class="mb-12">Acesso não autorizado. Entre com uma conta que tenha permissão para esta página.</p>
        <div class="flex justify-end"><a routerLink="/" class="rounded bg-primary px-8 py-3 text-white hover:bg-primary-hover">Voltar</a></div>
      </section>
    </div>
  `
})
export class AccessDeniedComponent {}
