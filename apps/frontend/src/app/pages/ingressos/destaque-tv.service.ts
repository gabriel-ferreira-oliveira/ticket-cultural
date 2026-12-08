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
    this.atualizacoes.next({ eventoId, assentoIds });
  }

  limpar(eventoId: string): void {
    this.atualizacoes.next(null);
    this.http
      .delete<void>(`${environment.apiUrl}/eventos/${eventoId}/destaque`)
      .subscribe({ error: () => undefined });
  }

  descartar(): void {
    this.assinatura.unsubscribe();
  }
}
