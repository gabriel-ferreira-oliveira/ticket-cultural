import { HttpStatus, Injectable } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import {
  CriarDependenteInput,
  CriarEspectadorRapidoInput,
  DependenteResumo,
  EspectadorPort,
  EspectadorResumo,
} from '../../application/ports/espectador.port';
import { ingressoDemoHabilitado } from '../demo/ingresso-demo.config';
import { DemoEspectadorStore } from './demo-espectador.store';

@Injectable()
export class DemoEspectadorAdapter implements EspectadorPort {
  constructor(private readonly store: DemoEspectadorStore) {}

  buscarPorCpfOuNome(termo: string): Promise<EspectadorResumo[]> {
    if (!ingressoDemoHabilitado()) {
      return Promise.resolve([]);
    }
    return Promise.resolve(this.store.buscarPorCpfOuNome(termo));
  }

  buscarPorId(id: number): Promise<EspectadorResumo | null> {
    if (!ingressoDemoHabilitado()) {
      return Promise.resolve(null);
    }
    return Promise.resolve(this.store.buscarPorId(id));
  }

  criarRapido(dados: CriarEspectadorRapidoInput): Promise<EspectadorResumo> {
    this.garantirDemoHabilitada();
    return Promise.resolve(this.store.criarRapido(dados));
  }

  adicionarDependente(
    espectadorId: number,
    dados: CriarDependenteInput,
  ): Promise<DependenteResumo> {
    this.garantirDemoHabilitada();
    return Promise.resolve(this.store.adicionarDependente(espectadorId, dados));
  }

  private garantirDemoHabilitada(): void {
    if (!ingressoDemoHabilitado()) {
      throw new BusinessException(
        'O cadastro demo de espectador está desabilitado',
        'TICKET_EVENT_UNAVAILABLE',
        HttpStatus.NOT_FOUND,
      );
    }
  }
}
