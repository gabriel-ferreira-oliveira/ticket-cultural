import { Inject, Injectable } from '@nestjs/common';
import { ConsultarMapaPublico } from './consultar-mapa-publico.use-case';
import { LimitadorDeDestaque } from '../limitador-de-destaque';
import { DestaqueConflitoError } from '../../domain/errors/destaque-conflito.error';
import { EventoTvNaoAtivoError } from '../../domain/errors/evento-tv-nao-ativo.error';
import {
  EVENTO_ATIVO_PORT,
  type EventoAtivoPort,
} from '../ports/evento-ativo.port';
import {
  REGISTRO_DE_DESTAQUES_PORT,
  type RegistroDeDestaquesPort,
} from '../ports/registro-de-destaques.port';
import type { ResultadoDestaque } from '../../domain/politica-de-destaque';

@Injectable()
export class DestacarAssentos {
  constructor(
    @Inject(EVENTO_ATIVO_PORT)
    private readonly eventoAtivo: EventoAtivoPort,
    private readonly consultarMapaPublico: ConsultarMapaPublico,
    @Inject(REGISTRO_DE_DESTAQUES_PORT)
    private readonly registro: RegistroDeDestaquesPort,
    private readonly limitador: LimitadorDeDestaque,
  ) {}

  async executar(
    usuarioId: string,
    eventoId: string,
    assentoIds: readonly string[],
    agora: number = Date.now(),
  ): Promise<ResultadoDestaque> {
    this.limitador.consumir(usuarioId, agora);
    const evento = await this.eventoAtivo.buscar();
    if (!evento || evento.id !== eventoId) {
      throw new EventoTvNaoAtivoError();
    }

    const ids = assentoIds.map((id) => id.trim());
    if (ids.some((id) => id.length === 0)) {
      throw new DestaqueConflitoError(['']);
    }

    const mapa = await this.consultarMapaPublico.executar(agora);
    const porIdentificacao = new Map(
      mapa.assentos.map((assento) => [assento.identificacao, assento]),
    );
    const invalidos = ids.filter((id) => !porIdentificacao.get(id)?.disponivel);
    if (invalidos.length > 0) {
      throw new DestaqueConflitoError([...new Set(invalidos)]);
    }

    return this.registro.atualizar(usuarioId, eventoId, ids, agora);
  }
}
