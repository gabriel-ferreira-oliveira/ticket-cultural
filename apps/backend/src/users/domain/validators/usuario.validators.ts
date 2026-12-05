import { UsuarioDomainError } from '../errors/usuario-domain.errors';

export function normalizarEmail(email: string): string {
  const emailValidado = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValidado)) {
    throw new UsuarioDomainError('EMAIL_INVALIDO', 'E-mail inválido');
  }

  return emailValidado;
}

export function normalizarCpf(cpf: string): string {
  const cpfLimpo = cpf.replace(/[.\-]/g, '');

  if (!/^\d{11}$/.test(cpfLimpo) || /^(\d)\1{10}$/.test(cpfLimpo)) {
    throw new UsuarioDomainError('CPF_INVALIDO', 'CPF inválido');
  }

  for (let posicao = 9; posicao <= 10; posicao++) {
    let soma = 0;

    for (let i = 0; i < posicao; i++) {
      soma += Number(cpfLimpo[i]) * (posicao + 1 - i);
    }

    const resto = (soma * 10) % 11;
    const digitoEsperado = resto === 10 ? 0 : resto;

    if (digitoEsperado !== Number(cpfLimpo[posicao])) {
      throw new UsuarioDomainError('CPF_INVALIDO', 'CPF inválido');
    }
  }

  return cpfLimpo;
}

export function normalizarCEP(cep: string): string {
  const normaldoCEP = cep.replace('-', '');

  if (!/^\d{8}$/.test(normaldoCEP)) {
    throw new UsuarioDomainError('CEP_INVALIDO', 'CEP inválido');
  }

  return normaldoCEP;
}

export function normalizarTelefone(telefone: string): string {
  const normalizarTelefone = telefone.replace(/[\s()-]/g, '');

  if (!/^\d{10,11}$/.test(normalizarTelefone)) {
    throw new UsuarioDomainError('TELEFONE_INVALIDO', 'Telefone inválido');
  }

  return normalizarTelefone;
}

export function validarSenhaForte(senha: string): void {
  if (
    senha.length < 8 ||
    !/[A-Z]/.test(senha) ||
    !/[a-z]/.test(senha) ||
    !/[0-9]/.test(senha) ||
    !/[^A-Za-z0-9\s]/.test(senha)
  ) {
    throw new UsuarioDomainError(
      'SENHA_FRACA',
      'Senha não atende aos requisitos',
    );
  }
}
