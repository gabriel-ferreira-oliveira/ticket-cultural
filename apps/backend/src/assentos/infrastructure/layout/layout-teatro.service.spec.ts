import { LayoutTeatroService } from './layout-teatro.service';

describe('LayoutTeatroService', () => {
  const service = new LayoutTeatroService();
  const layout = service.carregar();

  it('carrega os 390 assentos e mantém IMP fora do mapa', () => {
    expect(layout.assentos).toHaveLength(390);
    expect(
      layout.assentos.filter((assento) => assento.fila === 'IMP'),
    ).toHaveLength(2);
    expect(
      layout.assentos
        .filter((assento) => assento.fila === 'IMP')
        .every((assento) => assento.exibirNoMapa === false),
    ).toBe(true);
  });

  it('posiciona os 388 assentos fixos dentro do viewBox do mapa', () => {
    const assentosNoMapa = layout.assentos.filter(
      (assento) => assento.exibirNoMapa,
    );

    expect(assentosNoMapa).toHaveLength(388);
    expect(
      assentosNoMapa.every(
        (assento) =>
          assento.x !== null &&
          assento.y !== null &&
          assento.x >= 0 &&
          assento.x <= 1444 &&
          assento.y >= 110 &&
          assento.y <= 730,
      ),
    ).toBe(true);
  });

  it('numera cada fileira de 1..N sem repetição nem buraco', () => {
    const porFila = new Map<string, number[]>();

    for (const assento of layout.assentos) {
      if (assento.fila === 'IMP') {
        continue;
      }
      const numeros = porFila.get(assento.fila) ?? [];
      numeros.push(assento.numero);
      porFila.set(assento.fila, numeros);
    }

    for (const numeros of porFila.values()) {
      const ordenados = [...numeros].sort((a, b) => a - b);
      expect(ordenados).toEqual(
        Array.from({ length: ordenados.length }, (_, indice) => indice + 1),
      );
    }
  });

  it('não repete fila e número e mantém os setores do preview', () => {
    const chaves = layout.assentos.map(
      (assento) => `${assento.fila}:${assento.numero}`,
    );

    expect(new Set(chaves).size).toBe(chaves.length);
    expect(
      new Set(
        layout.assentos
          .filter((assento) => assento.exibirNoMapa)
          .map((assento) => assento.setor),
      ),
    ).toEqual(new Set(['ESQUERDO', 'CENTRAL', 'DIREITO']));
  });
});
