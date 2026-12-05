import { AssentoNaoEncontradoError } from '../../domain/errors/assento-nao-encontrado.error';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';

export interface AssentoDetalhado {
  assento: AssentoRegistro;
  temIngresso: boolean;
  temIngressoFuturo: boolean;
}

export class DetalharAssento {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly ingressos: IngressoConsultaPort,
  ) {}

  async executar(id: string): Promise<AssentoDetalhado> {
    const assento = await this.assentos.buscarPorId(id);
    if (!assento) {
      throw new AssentoNaoEncontradoError();
    }

    const [comIngresso, futuros] = await Promise.all([
      this.ingressos.buscarAssentosComIngresso([id]),
      this.ingressos.buscarAssentosComIngressoFuturo([id]),
    ]);

    return {
      assento,
      temIngresso: comIngresso.has(id),
      temIngressoFuturo: futuros.has(id),
    };
  }
}
