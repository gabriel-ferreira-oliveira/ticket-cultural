import { Injectable } from '@nestjs/common';
import type { EventoAtivoTvDto } from '@repo/utils';
import type { EventoAtivoPort } from '../../application/ports/evento-ativo.port';
import { tvDemoHabilitado } from '../demo/tv-demo.config';

export const EVENTO_DEMO_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

@Injectable()
export class EventoAtivoDemoAdapter implements EventoAtivoPort {
  buscar(): Promise<EventoAtivoTvDto | null> {
    if (!tvDemoHabilitado()) {
      return Promise.resolve(null);
    }

    const hoje = new Date();
    const inicio = new Date(hoje);
    inicio.setHours(20, 0, 0, 0);
    const fim = new Date(hoje);
    fim.setHours(22, 0, 0, 0);

    return Promise.resolve({
      id: EVENTO_DEMO_ID,
      titulo: 'Concerto de Inverno',
      descricao: 'Evento de demonstração da TV do saguão',
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      sala: 'Teatro Municipal',
      demo: true,
    });
  }
}
