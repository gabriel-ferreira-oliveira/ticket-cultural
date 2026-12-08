import { AssentoEmissaoAdapter } from './assento-emissao.adapter';
import type {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../../application/ports/assento-repositorio.port';
import type { BloqueioAssentoRepositorioPort } from '../../application/ports/bloqueio-assento-repositorio.port';
import type { IngressoConsultaPort } from '../../application/ports/ingresso-consulta.port';

function assento(
  id: string,
  fila: string,
  numero: number,
): AssentoRegistro {
  return {
    id,
    fila,
    numero,
    tipo: 'SIMPLES',
    preferencial: false,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    ultimoUsuarioId: null,
  };
}

describe('AssentoEmissaoAdapter', () => {
  it('marca bloqueado e ocupado a partir das consultas reais', async () => {
    const carregarParaEmissao = jest
      .fn()
      .mockResolvedValue([
        assento('a1', 'A', 1),
        assento('a2', 'A', 2),
        assento('a3', 'A', 3),
      ]);
    const listarVigentes = jest
      .fn()
      .mockResolvedValue([{ assentoId: 'a1' }]);
    const buscarValidos = jest.fn().mockResolvedValue(new Set(['a2']));

    const adapter = new AssentoEmissaoAdapter(
      { carregarParaEmissao } as unknown as AssentoRepositorioPort,
      { listarVigentes } as unknown as BloqueioAssentoRepositorioPort,
      {
        buscarAssentosComIngressoValidoNoEscopo: buscarValidos,
      } as unknown as IngressoConsultaPort,
    );

    const registros = await adapter.carregarParaEmissao('evento-1', [
      'a1',
      'a2',
      'a3',
    ]);

    expect(registros).toHaveLength(3);
    expect(registros[0]).toMatchObject({
      id: 'a1',
      bloqueado: true,
      ocupado: false,
    });
    expect(registros[1]).toMatchObject({
      id: 'a2',
      bloqueado: false,
      ocupado: true,
    });
    expect(registros[2]).toMatchObject({
      id: 'a3',
      bloqueado: false,
      ocupado: false,
    });
    expect(carregarParaEmissao).toHaveBeenCalledWith(['a1', 'a2', 'a3']);
    expect(listarVigentes).toHaveBeenCalledWith('evento-1');
    expect(buscarValidos).toHaveBeenCalledWith(
      ['a1', 'a2', 'a3'],
      'evento-1',
    );
  });
});
