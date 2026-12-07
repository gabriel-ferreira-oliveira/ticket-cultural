import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { DestaqueTvDto } from '@repo/utils';
import { Subject } from 'rxjs';
import type { ResultadoDestaque } from '../../domain/politica-de-destaque';
import { PoliticaDeDestaque } from '../../domain/politica-de-destaque';
import type { RegistroDeDestaquesPort } from '../../application/ports/registro-de-destaques.port';

@Injectable()
export class RegistroDeDestaquesEmMemoria
  implements RegistroDeDestaquesPort, OnModuleInit, OnModuleDestroy
{
  private readonly politica = new PoliticaDeDestaque();
  private readonly atualizacoes = new Subject<ResultadoDestaque>();
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly atualizacoes$ = this.atualizacoes.asObservable();

  onModuleInit(): void {
    this.timer = setInterval(() => this.expirar(Date.now()), 1000);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.atualizacoes.complete();
  }

  atualizar(
    usuarioId: string,
    eventoId: string,
    assentoIds: readonly string[],
    agora: number,
  ): ResultadoDestaque {
    const resultado = this.politica.atualizar(
      usuarioId,
      eventoId,
      assentoIds,
      agora,
    );
    if (resultado.mudou) {
      this.atualizacoes.next(resultado);
    }
    return resultado;
  }

  remover(
    usuarioId: string,
    eventoId: string,
    agora: number,
  ): ResultadoDestaque | null {
    const resultado = this.politica.remover(usuarioId, eventoId, agora);
    if (resultado?.mudou) {
      this.atualizacoes.next(resultado);
    }
    return resultado;
  }

  snapshot(eventoId: string, agora: number): DestaqueTvDto {
    return this.politica.snapshot(eventoId, agora);
  }

  expirar(agora: number): ResultadoDestaque[] {
    const resultados = this.politica.expirar(agora);
    for (const resultado of resultados) {
      if (resultado.mudou) {
        this.atualizacoes.next(resultado);
      }
    }
    return resultados;
  }
}
