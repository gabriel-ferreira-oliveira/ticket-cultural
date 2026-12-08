import { Component, input } from '@angular/core';
import type { AbstractControl } from '@angular/forms';

@Component({
  selector: 'app-mensagem-erro',
  standalone: true,
  template: `@if (texto()) {
    <p class="mensagem-erro" role="alert">{{ texto() }}</p>
  }`,
  styles: [
    `
      .mensagem-erro {
        color: #b42318;
        font-size: 0.875rem;
        margin: 0.3rem 0;
      }
    `,
  ],
})
export class MensagemErroComponent {
  readonly mensagem = input('');
  readonly controle = input<AbstractControl | null>(null);
  readonly nome = input('Campo');
  texto(): string {
    if (this.mensagem()) return this.mensagem();
    const controle = this.controle();
    if (!controle || !controle.touched || !controle.errors) return '';
    if (controle.hasError('serverError')) return String(controle.getError('serverError'));
    if (controle.hasError('required')) return `${this.nome()} é obrigatório.`;
    if (controle.hasError('email')) return 'Informe um e-mail válido.';
    if (controle.hasError('cpfInvalido')) return 'Informe um CPF válido.';
    if (controle.hasError('telefoneInvalido'))
      return 'Informe um telefone com DDD e 10 ou 11 dígitos.';
    if (controle.hasError('cepInvalido')) return 'Informe um CEP com 8 dígitos.';
    if (controle.hasError('dataInvalida')) return 'Informe uma data de nascimento anterior a hoje.';
    if (controle.hasError('espacos')) return `${this.nome()} é obrigatório.`;
    if (controle.hasError('maxlength')) return `${this.nome()} ultrapassa o limite permitido.`;
    if (controle.hasError('minlength') || controle.hasError('pattern'))
      return 'A senha deve ter ao menos 8 caracteres, incluindo maiúscula, minúscula, número e caractere especial.';
    return `Confira o valor de ${this.nome().toLowerCase()}.`;
  }
}
