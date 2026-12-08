import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type { EventoDto } from '@repo/utils';
import { environment } from '../../../environments/environment';

export interface EventoResumo {
  id: string;
  nome: string;
  inicio: string;
}

interface EventoAtivoResposta {
  eventoAtivo: { evento: EventoDto } | null;
  proximoEvento: { evento: EventoDto } | null;
}

@Injectable({
  providedIn: 'root',
})
export class EventosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/evento-ativo`;

  listarFuturos(): Observable<EventoResumo[]> {
    return this.http.get<EventoAtivoResposta>(this.url).pipe(
      map((resposta) => {
        const eventos = [
          resposta.eventoAtivo?.evento ?? null,
          resposta.proximoEvento?.evento ?? null,
        ].filter((evento): evento is EventoDto => evento !== null);

        const vistos = new Set<string>();
        return eventos
          .filter((evento) => {
            if (vistos.has(evento.id)) {
              return false;
            }
            vistos.add(evento.id);
            return true;
          })
          .map((evento) => ({
            id: evento.id,
            nome: evento.titulo,
            inicio: evento.data_horario_inicio,
          }))
          .sort(
            (a, b) =>
              new Date(a.inicio).getTime() - new Date(b.inicio).getTime(),
          );
      }),
    );
  }
}
