import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TV_DESTAQUE_RENOVACAO_MS } from '@repo/utils';
import {
  EMPTY,
  Subject,
  Subscription,
  catchError,
  debounce,
  exhaustMap,
  interval,
  of,
  startWith,
  switchMap,
  throwError,
  timer,
} from 'rxjs';
import { environment } from '../../../environments/environment';

interface DestaquePayload {
  eventoId: string;
  assentoIds: string[];
}

const DEBOUNCE_DESTAQUE_MS = 200;

@Injectable({
  providedIn: 'root',
})
export class DestaqueTvService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly atualizacoes = new Subject<DestaquePayload | null>();
  private readonly assinatura: Subscription;

  private eventoDestacado: string | null = null;
  private assentosDestacados: string[] = [];

  constructor() {
    this.assinatura = this.atualizacoes
      .pipe(
        debounce((payload) => (payload ? timer(DEBOUNCE_DESTAQUE_MS) : of(0))),
        switchMap((payload) => {
          if (!payload || payload.assentoIds.length === 0) {
            return EMPTY;
          }
          return interval(TV_DESTAQUE_RENOVACAO_MS).pipe(
            startWith(0),
            exhaustMap(() =>
              this.http
                .put<void>(
                  `${environment.apiUrl}/eventos/${payload.eventoId}/destaque`,
                  { assentoIds: payload.assentoIds },
                )
                .pipe(
                  catchError((erro: unknown) =>
                    this.deveInterromperRenovacao(erro)
                      ? throwError(() => erro)
                      : EMPTY,
                  ),
                ),
            ),
            catchError(() => EMPTY),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  atualizar(eventoId: string, assentoIds: string[]): void {
    if (
      this.eventoDestacado === eventoId &&
      this.mesmaSelecao(this.assentosDestacados, assentoIds)
    ) {
      return;
    }

    this.eventoDestacado = eventoId;
    this.assentosDestacados = [...assentoIds];
    this.atualizacoes.next({ eventoId, assentoIds: [...assentoIds] });
  }

  /**
   * Limpa o destaque apenas quando existe um destaque ativo. Isso evita
   * requisições repetidas quando o efeito da tela roda novamente sem que a
   * seleção tenha mudado.
   */
  limpar(): void {
    const eventoId = this.eventoDestacado;
    if (!eventoId) {
      return;
    }

    this.eventoDestacado = null;
    this.assentosDestacados = [];
    this.atualizacoes.next(null);
    this.http
      .delete<void>(`${environment.apiUrl}/eventos/${eventoId}/destaque`)
      .subscribe({ error: () => undefined });
  }

  descartar(): void {
    this.assinatura.unsubscribe();
  }

  private deveInterromperRenovacao(erro: unknown): boolean {
    return (
      erro instanceof HttpErrorResponse &&
      (erro.status === 400 ||
        erro.status === 401 ||
        erro.status === 403 ||
        erro.status === 409)
    );
  }

  private mesmaSelecao(atual: readonly string[], novo: readonly string[]): boolean {
    if (atual.length !== novo.length) {
      return false;
    }
    const atuais = new Set(atual);
    return novo.every((id) => atuais.has(id));
  }
}
