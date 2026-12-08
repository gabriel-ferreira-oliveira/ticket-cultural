import type { DestaqueTvDto } from '@repo/utils';
import type { Observable } from 'rxjs';
import type { ResultadoDestaque } from '../../domain/politica-de-destaque';

export interface RegistroDeDestaquesPort {
  readonly atualizacoes$: Observable<ResultadoDestaque>;

  atualizar(
    usuarioId: string,
    eventoId: string,
    assentoIds: readonly string[],
    agora: number,
  ): ResultadoDestaque;

  remover(
    usuarioId: string,
    eventoId: string,
    agora: number,
  ): ResultadoDestaque | null;

  snapshot(eventoId: string, agora: number): DestaqueTvDto;

  expirar(agora: number): ResultadoDestaque[];
}

export const REGISTRO_DE_DESTAQUES_PORT = Symbol('REGISTRO_DE_DESTAQUES_PORT');
