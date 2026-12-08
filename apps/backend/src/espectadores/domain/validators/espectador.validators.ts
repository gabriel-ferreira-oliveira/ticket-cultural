export class EspectadorValidacaoError extends Error {
  constructor(readonly codigo: string, mensagem: string) {
    super(mensagem);
    this.name = 'EspectadorValidacaoError';
  }
}

export function normalizarCpf(valor: string): string {
  const cpf = valor.replace(/[.\-]/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
    throw new EspectadorValidacaoError('CPF_INVALIDO', 'CPF inválido');
  }
  for (let posicao = 9; posicao <= 10; posicao++) {
    let soma = 0;
    for (let i = 0; i < posicao; i++) {
      soma += Number(cpf[i]) * (posicao + 1 - i);
    }
    const resto = (soma * 10) % 11;
    if (Number(cpf[posicao]) !== (resto === 10 ? 0 : resto)) {
      throw new EspectadorValidacaoError('CPF_INVALIDO', 'CPF inválido');
    }
  }
  return cpf;
}

export function normalizarEmail(valor: string): string {
  const email = valor.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new EspectadorValidacaoError('EMAIL_INVALIDO', 'E-mail inválido');
  }
  return email;
}

export function normalizarCep(valor: string): string {
  const cep = valor.replace('-', '');
  if (!/^\d{8}$/.test(cep)) {
    throw new EspectadorValidacaoError('CEP_INVALIDO', 'CEP inválido');
  }
  return cep;
}

export function normalizarTelefone(valor: string): string {
  const telefone = valor.replace(/[\s()-]/g, '');
  if (!/^\d{10,11}$/.test(telefone)) {
    throw new EspectadorValidacaoError('TELEFONE_INVALIDO', 'Telefone inválido');
  }
  return telefone;
}
