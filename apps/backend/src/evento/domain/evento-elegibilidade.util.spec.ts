import {
  calcularJanelaDeEmissao,
  eventoElegivelParaEmissao,
  eventoTemAberturaFutura,
} from './evento-elegibilidade.util';

const agora = new Date(2026, 11, 8, 12);

function criarEvento(overrides: Partial<Parameters<typeof calcularJanelaDeEmissao>[0]> = {}) {
  return {
    antecedencia_emissao_hora: 2,
    tempo_tolerancia: 30,
    data_horario_inicio: new Date(2026, 11, 8, 14),
    data_horario_fim: new Date(2026, 11, 8, 16),
    deletedAt: null,
    status: 'Não Iniciado',
    ...overrides,
  };
}

describe('política de elegibilidade do evento', () => {
  it('calcula abertura em horas e encerramento pelo menor limite, em minutos', () => {
    const janela = calcularJanelaDeEmissao(
      criarEvento({
        tempo_tolerancia: 180,
        data_horario_fim: new Date(2026, 11, 8, 16),
      }),
    );

    expect(janela).toEqual({
      abreEm: new Date(2026, 11, 8, 12),
      encerraEm: new Date(2026, 11, 8, 16),
    });
  });

  it('considera inclusivos os limites de abertura e encerramento', () => {
    const evento = criarEvento();

    expect(eventoElegivelParaEmissao(evento, agora)).toBe(true);
    expect(
      eventoElegivelParaEmissao(
        evento,
        new Date(2026, 11, 8, 14, 30),
      ),
    ).toBe(true);
    expect(
      eventoElegivelParaEmissao(
        evento,
        new Date(2026, 11, 8, 11, 59, 59, 999),
      ),
    ).toBe(false);
    expect(
      eventoElegivelParaEmissao(
        evento,
        new Date(2026, 11, 8, 14, 30, 0, 1),
      ),
    ).toBe(false);
  });

  it('exclui registros soft-deleted e estados de ciclo de vida indisponíveis', () => {
    expect(
      eventoElegivelParaEmissao(
        criarEvento({ deletedAt: new Date('2026-12-08T10:00:00.000Z') }),
        agora,
      ),
    ).toBe(false);
    expect(
      eventoElegivelParaEmissao(criarEvento({ status: 'Cancelado' }), agora),
    ).toBe(false);
    expect(
      eventoElegivelParaEmissao(criarEvento({ status: 'Desabilitado' }), agora),
    ).toBe(false);
  });

  it('identifica abertura futura apenas para evento iniciado no dia local consultado', () => {
    const evento = criarEvento({
      antecedencia_emissao_hora: 1,
      data_horario_inicio: new Date(2026, 11, 8, 14),
      data_horario_fim: new Date(2026, 11, 8, 16),
    });

    expect(
      eventoTemAberturaFutura(
        evento,
        agora,
        new Date(2026, 11, 8),
        new Date(2026, 11, 9),
      ),
    ).toBe(true);
    expect(
      eventoTemAberturaFutura(
        evento,
        agora,
        new Date(2026, 11, 9),
        new Date(2026, 11, 10),
      ),
    ).toBe(false);
  });

  it('rejeita configuração temporal inválida em vez de mascarar inconsistência', () => {
    expect(() =>
      calcularJanelaDeEmissao(criarEvento({ tempo_tolerancia: -1 })),
    ).toThrow('tempo_tolerancia deve ser um inteiro não negativo');
  });
});
