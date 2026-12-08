import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';

export interface AvaliacaoSenhaForte {
  valida: boolean;
  faltantes: string[];
}

const REQUISITOS: Array<{ rotulo: string; atende: (senha: string) => boolean }> =
  [
    { rotulo: 'no mínimo 8 caracteres', atende: (senha) => senha.length >= 8 },
    { rotulo: 'uma letra maiúscula', atende: (senha) => /[A-Z]/.test(senha) },
    { rotulo: 'uma letra minúscula', atende: (senha) => /[a-z]/.test(senha) },
    { rotulo: 'um número', atende: (senha) => /[0-9]/.test(senha) },
    {
      rotulo: 'um caractere especial',
      atende: (senha) => /[^A-Za-z0-9\s]/.test(senha),
    },
  ];

export function avaliarSenhaForte(valor: unknown): AvaliacaoSenhaForte {
  const senha = typeof valor === 'string' ? valor : '';
  const faltantes = REQUISITOS.filter(
    (requisito) => !requisito.atende(senha),
  ).map((requisito) => requisito.rotulo);

  return {
    valida: faltantes.length === 0,
    faltantes,
  };
}

export const senhaForteValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const avaliacao = avaliarSenhaForte(control.value);
  return avaliacao.valida ? null : { senhaFraca: avaliacao.faltantes };
};

export function senhasIguaisValidator(
  campoNovaSenha: string,
  campoConfirmacao: string,
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const novaSenha = control.get(campoNovaSenha)?.value;
    const confirmacao = control.get(campoConfirmacao)?.value;

    if (!confirmacao) {
      return null;
    }

    return novaSenha === confirmacao ? null : { senhasDiferentes: true };
  };
}
