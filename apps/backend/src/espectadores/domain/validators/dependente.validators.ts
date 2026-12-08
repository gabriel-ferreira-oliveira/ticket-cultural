export class DependenteValidacaoError extends Error {
  constructor(
    readonly codigo: string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'DependenteValidacaoError';
  }
}

export function validarQuantidadeDependentes(quantidade: number): void {
  if (!Number.isInteger(quantidade) || quantidade < 0 || quantidade > 4) {
    throw new DependenteValidacaoError(
      'DEPENDENTES_LIMITE',
      'O titular pode ter até quatro dependentes',
    );
  }
}

export function dataAtualSaoPaulo(agora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  const valor = (tipo: string): string =>
    partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

export function validarDataNascimentoDependente(
  nascimento: string,
  hoje = dataAtualSaoPaulo(),
): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento)) {
    throw new DependenteValidacaoError(
      'DEPENDENTE_DATA_INVALIDA',
      'Data de nascimento inválida',
    );
  }
  const [ano, mes, dia] = nascimento.split('-').map(Number);
  const data = new Date(`${nascimento}T00:00:00.000Z`);
  if (
    Number.isNaN(data.getTime()) ||
    data.toISOString().slice(0, 10) !== nascimento ||
    nascimento > hoje ||
    ano < 1
  ) {
    throw new DependenteValidacaoError(
      'DEPENDENTE_DATA_INVALIDA',
      'Data de nascimento inválida',
    );
  }
  const [anoAtual, mesAtual, diaAtual] = hoje.split('-').map(Number);
  const idade =
    anoAtual -
    ano -
    (mesAtual < mes || (mesAtual === mes && diaAtual < dia) ? 1 : 0);
  if (idade >= 18)
    throw new DependenteValidacaoError(
      'DEPENDENTE_MAIOR_IDADE',
      'Dependente deve ser menor de 18 anos; o adulto deve ter cadastro próprio',
    );
}
