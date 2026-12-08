import { Inject, Injectable } from '@nestjs/common';
import { LimitadorDeDestaque } from '../limitador-de-destaque';
import { EventoTvNaoAtivoError } from '../../domain/errors/evento-tv-nao-ativo.error';
import {
  EVENTO_ATIVO_PORT,
  type EventoAtivoPort,
} from '../ports/evento-ativo.port';
import {
  REGISTRO_DE_DESTAQUES_PORT,
  type RegistroDeDestaquesPort,
} from '../ports/registro-de-destaques.port';

@Injectable()
export class RemoverDestaque {
  constructor(
    @Inject(EVENTO_ATIVO_PORT)
    private readonly eventoAtivo: EventoAtivoPort,
    @Inject(REGISTRO_DE_DESTAQUES_PORT)
    private readonly registro: RegistroDeDestaquesPort,
    private readonly limitador: LimitadorDeDestaque,
  ) {}

  async executar(
    usuarioId: string,
    eventoId: string,
    agora: number = Date.now(),
  ): Promise<void> {
    this.limitador.consumir(usuarioId, agora);
    const evento = await this.eventoAtivo.buscar();
    if (!evento || evento.id !== eventoId) {
      throw new EventoTvNaoAtivoError();
    }
    this.registro.remover(usuarioId, eventoId, agora);
  }
}
