import { Injectable, Logger } from '@nestjs/common';
import {
  EMPTY,
  Observable,
  concat,
  defer,
  from,
  interval,
  map,
  merge,
  switchMap,
  catchError,
} from 'rxjs';
import { PublicadorDeMapa } from '../../common/events/publicador-de-mapa.service';
import { ConsultarMapaPublico } from '../application/use-cases/consultar-mapa-publico.use-case';
import {
  REGISTRO_DE_DESTAQUES_PORT,
  type RegistroDeDestaquesPort,
} from '../application/ports/registro-de-destaques.port';
import { Inject } from '@nestjs/common';

export interface TvSseMessage {
  type: 'snapshot' | 'mapa' | 'destaque' | 'ping';
  data: unknown;
}

@Injectable()
export class TvStreamService {
  private readonly logger = new Logger(TvStreamService.name);

  constructor(
    private readonly mapaPublico: ConsultarMapaPublico,
    @Inject(REGISTRO_DE_DESTAQUES_PORT)
    private readonly registro: RegistroDeDestaquesPort,
    private readonly publicadorDeMapa: PublicadorDeMapa,
  ) {}

  conectar(agora: number = Date.now()): Observable<TvSseMessage> {
    const inicial$ = defer(() => from(this.mapaPublico.executar(agora))).pipe(
      map((dados) => ({ type: 'snapshot' as const, data: dados })),
    );

    const destaques$ = this.registro.atualizacoes$.pipe(
      map((resultado) => ({
        type: 'destaque' as const,
        data: {
          eventoId: resultado.eventoId,
          ...resultado.destaque,
        },
      })),
    );

    const mapa$ = this.publicadorDeMapa.atualizacoes$.pipe(
      switchMap(() =>
        from(this.mapaPublico.executar()).pipe(
          map((dados) => ({ type: 'mapa' as const, data: dados })),
        ),
      ),
      catchError((erro: unknown) => {
        this.logger.error(
          `Falha ao atualizar o mapa público: ${
            erro instanceof Error ? erro.message : String(erro)
          }`,
        );
        return EMPTY;
      }),
    );

    const ping$ = interval(15_000).pipe(
      map(() => ({
        type: 'ping' as const,
        data: { em: new Date().toISOString() },
      })),
    );

    return concat(inicial$, merge(destaques$, mapa$, ping$));
  }
}
