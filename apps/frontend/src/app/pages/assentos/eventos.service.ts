import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, EMPTY, expand, map, reduce } from 'rxjs';
import type { EventoDto, PageResult } from '@repo/utils';
import { environment } from '../../../environments/environment';

export interface EventoResumo {
  id: string;
  nome: string;
  inicio: string;
  fim?: string;
  status?: string;
  organizadorSigla?: string | null;
  organizadorNome?: string | null;
}

export function formatarEtiquetaEvento(evento: EventoResumo): string {
  const data = new Date(evento.inicio);
  const prefixoData = Number.isNaN(data.getTime())
    ? ''
    : `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')} · ${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')} — `;
  const org = evento.organizadorSigla?.trim() || evento.organizadorNome?.trim();
  const sufixoOrg = org ? ` · ${org}` : '';
  return `${prefixoData}${evento.nome}${sufixoOrg}`;
}

function mapearEventoResumo(evento: EventoDto): EventoResumo {
  return {
    id: evento.id,
    nome: evento.titulo,
    inicio: evento.data_horario_inicio,
    ...(evento.data_horario_fim ? { fim: evento.data_horario_fim } : {}),
    ...(evento.status ? { status: evento.status } : {}),
    ...(evento.organizador?.sigla ? { organizadorSigla: evento.organizador.sigla } : {}),
    ...(evento.organizador?.nome ? { organizadorNome: evento.organizador.nome } : {}),
  };
}

@Injectable({
  providedIn: 'root',
})
export class EventosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/eventos`;

  buscarPorId(id: string): Observable<EventoResumo> {
    return this.http.get<EventoDto>(`${this.url}/${id}`).pipe(map(mapearEventoResumo));
  }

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
          .map(mapearEventoResumo)
          .sort(
            (a, b) =>
              new Date(a.inicio).getTime() - new Date(b.inicio).getTime(),
          );
      }),
    );
  }
}
