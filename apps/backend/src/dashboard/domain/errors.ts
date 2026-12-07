export class InvalidPeriodError extends Error {
  constructor(message = 'Período inválido') {
    super(message);
    this.name = 'InvalidPeriodError';
  }
}

export class InvalidComparisonSelectionError extends Error {
  constructor(message = 'Seleção de comparação inválida') {
    super(message);
    this.name = 'InvalidComparisonSelectionError';
  }
}

export class InvalidRetentionWindowError extends Error {
  constructor(message = 'Janela de retenção inválida') {
    super(message);
    this.name = 'InvalidRetentionWindowError';
  }
}

export class InvalidReportParametersError extends Error {
  constructor(message = 'Parâmetros do relatório inválidos') {
    super(message);
    this.name = 'InvalidReportParametersError';
  }
}

export class InsufficientDataError extends Error {
  constructor(message = 'Dados insuficientes') {
    super(message);
    this.name = 'InsufficientDataError';
  }
}

export class EventNotFoundError extends Error {
  constructor(message = 'Evento não encontrado') {
    super(message);
    this.name = 'EventNotFoundError';
  }
}

export class NoPriorYearDataError extends Error {
  constructor(message = 'Sem dados do ano anterior') {
    super(message);
    this.name = 'NoPriorYearDataError';
  }
}
