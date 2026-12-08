export function obterIntervaloDoDia(data: Date) {
  const inicio = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate(),
  );
  const fim = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate() + 1,
  );

  return { inicio, fim };
}