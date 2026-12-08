import type { Evento } from '../entities/evento.entity';

const MILISSEGUNDOS_POR_HORA = 60 * 60 * 1000;
const MILISSEGUNDOS_POR_MINUTO = 60 * 1000;
const STATUS_INDISPONIVEIS = new Set(['Cancelado', 'Desabilitado']);

export type EventoJanelaEmissao = Pick<
  Evento,
  | 'antecedencia_emissao_hora'
  | 'tempo_tolerancia'
  | 'data_horario_inicio'
  | 'data_horario_fim'
  | 'deletedAt'
  | 'status'
>;

export interface JanelaDeEmissao {
  abreEm: Date;
  encerraEm: Date;
}

export function calcularJanelaDeEmissao(
  evento: EventoJanelaEmissao,
): JanelaDeEmissao {
  if (
    !Number.isInteger(evento.antecedencia_emissao_hora) ||
    evento.antecedencia_emissao_hora < 0
  ) {
    throw new RangeError(
      'antecedencia_emissao_hora deve ser um inteiro não negativo',
    );
  }
  if (
    !Number.isInteger(evento.tempo_tolerancia) ||
    evento.tempo_tolerancia < 0
  ) {
    throw new RangeError('tempo_tolerancia deve ser um inteiro não negativo');
  }
  if (
    !Number.isFinite(evento.data_horario_inicio.getTime()) ||
    !Number.isFinite(evento.data_horario_fim.getTime())
  ) {
    throw new RangeError('Os horários do evento devem ser datas válidas');
  }

  const abreEm = new Date(
    evento.data_horario_inicio.getTime() -
      evento.antecedencia_emissao_hora * MILISSEGUNDOS_POR_HORA,
  );
  const encerraPorTolerancia = new Date(
    evento.data_horario_inicio.getTime() +
      evento.tempo_tolerancia * MILISSEGUNDOS_POR_MINUTO,
  );

  return {
    abreEm,
    encerraEm:
      encerraPorTolerancia < evento.data_horario_fim
        ? encerraPorTolerancia
        : evento.data_horario_fim,
  };
}

export function eventoElegivelParaEmissao(
  evento: EventoJanelaEmissao,
  instante: Date,
): boolean {
  if (
    evento.deletedAt !== null ||
    STATUS_INDISPONIVEIS.has(evento.status) ||
    !Number.isFinite(instante.getTime())
  ) {
    return false;
  }

  const janela = calcularJanelaDeEmissao(evento);
  return instante >= janela.abreEm && instante <= janela.encerraEm;
}

export function eventoTemAberturaFutura(
  evento: EventoJanelaEmissao,
  instante: Date,
  inicioDoDia: Date,
  fimDoDia: Date,
): boolean {
  if (
    evento.deletedAt !== null ||
    STATUS_INDISPONIVEIS.has(evento.status) ||
    !Number.isFinite(instante.getTime()) ||
    evento.data_horario_inicio < inicioDoDia ||
    evento.data_horario_inicio >= fimDoDia
  ) {
    return false;
  }

  return calcularJanelaDeEmissao(evento).abreEm > instante;
}
