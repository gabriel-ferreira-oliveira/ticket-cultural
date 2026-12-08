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

export function avaliarSenhaForte(senha: unknown): AvaliacaoSenhaForte {
  const valor = typeof senha === 'string' ? senha : '';
  const faltantes = REQUISITOS.filter((requisito) => !requisito.atende(valor)).map(
    (requisito) => requisito.rotulo,
  );

  return {
    valida: faltantes.length === 0,
    faltantes,
  };
}

export function mensagemSenhaForte(faltantes: string[]): string {
  if (faltantes.length === 0) {
    return 'A senha atende aos requisitos.';
  }

  return `A senha deve conter ${faltantes.join(', ')}.`;
}
