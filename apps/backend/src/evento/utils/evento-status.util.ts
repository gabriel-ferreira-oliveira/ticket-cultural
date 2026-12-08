export function calcularStatusEvento(
  dataInicio: Date,
  dataFim: Date,
  dataAtual = new Date(),
): string {
  if (dataAtual < dataInicio) {
    return 'Não Iniciado';
  }
  if (dataAtual < dataFim) {
    return 'Em Andamento';
  }
  return 'Concluído';
}
