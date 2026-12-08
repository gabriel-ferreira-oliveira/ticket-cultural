import { CenarioTvDemoAdapter } from './cenario-tv-demo.adapter';

describe('CenarioTvDemoAdapter', () => {
  const tvDemoOriginal = process.env.TV_DEMO;
  const ingressoDemoOriginal = process.env.INGRESSO_DEMO;

  afterEach(() => {
    if (tvDemoOriginal === undefined) {
      delete process.env.TV_DEMO;
    } else {
      process.env.TV_DEMO = tvDemoOriginal;
    }
    if (ingressoDemoOriginal === undefined) {
      delete process.env.INGRESSO_DEMO;
    } else {
      process.env.INGRESSO_DEMO = ingressoDemoOriginal;
    }
  });

  it('não acrescenta indisponibilidade quando a bilheteria demo está ativa', () => {
    process.env.TV_DEMO = 'true';
    process.env.INGRESSO_DEMO = 'true';

    const adapter = new CenarioTvDemoAdapter();

    expect(adapter.estaIndisponivel('A11')).toBe(false);
    expect(adapter.estaIndisponivel('B16')).toBe(false);
  });

  it('mantém o cenário extra quando a bilheteria demo está desativada', () => {
    process.env.TV_DEMO = 'true';
    process.env.INGRESSO_DEMO = 'false';

    const adapter = new CenarioTvDemoAdapter();

    expect(adapter.estaIndisponivel('A11')).toBe(true);
    expect(adapter.estaIndisponivel('B16')).toBe(true);
    expect(adapter.estaIndisponivel('A1')).toBe(false);
  });

  it('fica desativado quando TV_DEMO=false', () => {
    process.env.TV_DEMO = 'false';
    process.env.INGRESSO_DEMO = 'false';

    const adapter = new CenarioTvDemoAdapter();

    expect(adapter.estaIndisponivel('A11')).toBe(false);
  });
});
