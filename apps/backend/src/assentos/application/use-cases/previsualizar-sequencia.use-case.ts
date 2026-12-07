import {
  AssentoPrevistoDto,
  PreviaSequenciaDto,
  PreviaSequenciaResposta,
} from '@repo/utils';
import { gerarSequencia } from '../../domain/gerador-sequencia';
import { AssentoRepositorioPort } from '../ports/assento-repositorio.port';

export class PrevisualizarSequencia {
  constructor(private readonly assentos: AssentoRepositorioPort) {}

  async executar(dto: PreviaSequenciaDto): Promise<PreviaSequenciaResposta> {
    const identificacoes = gerarSequencia(dto.prefixo, dto.inicio, dto.fim);

    const resultados = await Promise.all(
      identificacoes.map(async (identificacao) => {
        const existente = await this.assentos.buscarPorIdentificacao(
          identificacao.fila,
          identificacao.numero,
        );
        return { identificacao, existente };
      }),
    );

    const conflitos = resultados
      .filter((item) => item.existente !== null)
      .map((item) => item.identificacao.valor);

    const assentos: AssentoPrevistoDto[] = identificacoes.map(
      (identificacao) => ({
        identificacao: identificacao.valor,
        fila: identificacao.fila,
        numero: identificacao.numero,
        tipo: dto.tipo,
        preferencial: dto.preferencial ?? false,
      }),
    );

    return {
      assentos,
      conflitos,
      quantidade: assentos.length,
    };
  }
}
