import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';
import type { EventoResumo } from '../ports/evento.port';

const HORA_MS = 60 * 60 * 1000;
const MINUTO_MS = 60 * 1000;

function eventoIndisponivel(evento: EventoResumo): boolean {
  return (
    evento.status === 'CANCELADO' || evento.status === 'DESABILITADO'
  );
}

export function estaNaJanelaEmissao(
  evento: EventoResumo,
  agora: Date,
): boolean {
  if (eventoIndisponivel(evento)) {
    return false;
  }

  const inicio = evento.inicio.getTime();
  const abertura = inicio - evento.antecedenciaEmissaoHoras * HORA_MS;
  const fechamento = inicio + evento.toleranciaEmissaoMinutos * MINUTO_MS;

  return agora.getTime() >= abertura && agora.getTime() <= fechamento;
}

export function podeCancelarOuTrocar(
  evento: EventoResumo,
  perfil: PerfilCodigo | null,
  agora: Date,
): boolean {
  if (eventoIndisponivel(evento) || perfil === null) {
    return false;
  }

  if (perfil === 2) {
    return agora.getTime() <= evento.fim.getTime();
  }

  return estaNaJanelaEmissao(evento, agora);
}

export function podeReimprimir(
  evento: EventoResumo,
  agora: Date,
): boolean {
  if (eventoIndisponivel(evento)) {
    return false;
  }

  return agora.getTime() < evento.inicio.getTime();
}
