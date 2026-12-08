import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { EventoDto } from '@repo/utils';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface EventoAtivoResposta {
  eventoAtivo: {
    evento: EventoDto;
    encerraEm: string;
  } | null;
  proximoEvento: {
    evento: EventoDto;
    aberturaEm: string;
  } | null;
}

@Injectable({
  providedIn: 'root',
})
export class EventoAtivoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/evento-ativo`;

  consultar(): Observable<EventoAtivoResposta> {
    return this.http.get<EventoAtivoResposta>(this.url);
  }
}
