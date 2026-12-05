import { BloqueioNaoEncontradoError } from '../../domain/errors/bloqueio-nao-encontrado.error';
import {
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
} from '../ports/bloqueio-assento-repositorio.port';

export class DetalharBloqueio {
  constructor(private readonly bloqueios: BloqueioAssentoRepositorioPort) {}

  async executar(id: string): Promise<BloqueioRegistro> {
    const bloqueio = await this.bloqueios.buscarPorId(id);
    if (!bloqueio) {
      throw new BloqueioNaoEncontradoError();
    }
    return bloqueio;
  }
}
