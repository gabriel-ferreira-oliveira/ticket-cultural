export function ingressoDemoHabilitado(): boolean {
  if (process.env.INGRESSO_DEMO === 'true') return true;
  if (process.env.INGRESSO_DEMO === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}
