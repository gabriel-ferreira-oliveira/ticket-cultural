import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, EMPTY, expand, map, reduce } from 'rxjs';
import type { EventoDto, PageResult } from '@repo/utils';
import { environment } from '../../../environments/environment';

export interface EventoResumo {
  id: string;
  nome: string;
  inicio: string;
}

@Injectable({
  providedIn: 'root',
})
export class EventosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/eventos`;

  listarFuturos(): Observable<EventoResumo[]> {
    const buscarPagina = (page: number): Observable<PageResult<EventoDto>> =>
      this.http.get<PageResult<EventoDto>>(this.url, { params: { page, limit: 100 } });

    return buscarPagina(1).pipe(
      expand((pagina) => pagina.page * pagina.limit < pagina.total
        ? buscarPagina(pagina.page + 1)
        : EMPTY),
      reduce((eventos: EventoDto[], pagina) => [...eventos, ...pagina.items], []),
      map((eventos) => {
        const agora = Date.now();
        return eventos
          .filter((evento) => new Date(evento.data_horario_fim).getTime() >= agora)
          .filter((evento) => !['Cancelado', 'Desabilitado'].includes(evento.status))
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
