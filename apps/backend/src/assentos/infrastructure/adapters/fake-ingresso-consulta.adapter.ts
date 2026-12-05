import { Injectable } from '@nestjs/common';
import { IngressoConsultaPort } from '../../application/ports/ingresso-consulta.port';

/**
 * Adaptador temporário até o módulo de Emissão existir.
 * Não há ingressos: as consultas retornam conjuntos vazios.
 */
@Injectable()
export class FakeIngressoConsultaAdapter implements IngressoConsultaPort {
  buscarAssentosComIngresso(): Promise<Set<string>> {
    return Promise.resolve(new Set<string>());
  }

  buscarAssentosComIngressoFuturo(): Promise<Set<string>> {
    return Promise.resolve(new Set<string>());
  }

  buscarAssentosComIngressoValidoNoEscopo(): Promise<Set<string>> {
    return Promise.resolve(new Set<string>());
  }
}
