import { AssentoNaoEncontradoError } from '../../domain/errors/assento-nao-encontrado.error';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';

export class DetalharAssento {
  constructor(private readonly assentos: AssentoRepositorioPort) {}

  async executar(id: string): Promise<AssentoRegistro> {
    const assento = await this.assentos.buscarPorId(id);
    if (!assento) {
      throw new AssentoNaoEncontradoError();
    }
    return assento;
  }
}
