import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EMPTY,
  Subject,
  Subscription,
  debounceTime,
  switchMap,
} from 'rxjs';
import { environment } from '../../../environments/environment';

interface DestaquePayload {
  eventoId: string;
  assentoIds: string[];
}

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
        debounceTime(200),
        switchMap((payload) =>
          payload
            ? this.http.put<void>(
                `${environment.apiUrl}/eventos/${payload.eventoId}/destaque`,
                { assentoIds: payload.assentoIds },
              )
            : EMPTY,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ error: () => undefined });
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

  private mesmaSelecao(atual: readonly string[], novo: readonly string[]): boolean {
    if (atual.length !== novo.length) {
      return false;
    }
    const atuais = new Set(atual);
    return novo.every((id) => atuais.has(id));
  }
}
