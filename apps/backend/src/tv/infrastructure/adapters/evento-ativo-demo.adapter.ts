import { Injectable } from '@nestjs/common';
import type { EventoAtivoTvDto } from '@repo/utils';
import { criarEventoDemo } from '../../../common/demo/evento-demo';
import type { EventoAtivoPort } from '../../application/ports/evento-ativo.port';
import { tvDemoHabilitado } from '../demo/tv-demo.config';

export { EVENTO_DEMO_ID } from '../../../common/demo/evento-demo';

@Injectable()
export class EventoAtivoDemoAdapter implements EventoAtivoPort {
  buscar(): Promise<EventoAtivoTvDto | null> {
    if (!tvDemoHabilitado()) {
      return Promise.resolve(null);
    }

    const demo = criarEventoDemo();

    return Promise.resolve({
      id: demo.id,
      titulo: demo.titulo,
      descricao: demo.descricao,
      inicio: demo.inicio.toISOString(),
      fim: demo.fim.toISOString(),
      sala: 'Teatro Municipal',
      demo: true,
    });
  }
}
