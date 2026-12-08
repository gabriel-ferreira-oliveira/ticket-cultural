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

  async buscarPorCpfOuNome(termo: string): Promise<EspectadorResumo[]> {
    if (!ingressoDemoHabilitado()) {
      return [];
    }
    return this.store.buscarPorCpfOuNome(termo);
  }

  async buscarPorId(id: number): Promise<EspectadorResumo | null> {
    if (!ingressoDemoHabilitado()) {
      return null;
    }
    return this.store.buscarPorId(id);
  }

  async criarRapido(
    dados: CriarEspectadorRapidoInput,
  ): Promise<EspectadorResumo> {
    this.garantirDemoHabilitada();
    return this.store.criarRapido(dados);
  }

  async adicionarDependente(
    espectadorId: number,
    dados: CriarDependenteInput,
  ): Promise<DependenteResumo> {
    this.garantirDemoHabilitada();
    return this.store.adicionarDependente(espectadorId, dados);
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
