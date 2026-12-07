export function tvDemoHabilitado(): boolean {
  if (process.env.TV_DEMO === 'true') return true;
  if (process.env.TV_DEMO === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}
