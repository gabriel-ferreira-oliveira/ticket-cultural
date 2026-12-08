/**
 * Controla apenas o cadastro demo de espectador. Eventos já usam o módulo
 * real e não dependem desta flag.
 */
export function ingressoDemoHabilitado(): boolean {
  if (process.env.INGRESSO_DEMO === 'true') return true;
  if (process.env.INGRESSO_DEMO === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}
