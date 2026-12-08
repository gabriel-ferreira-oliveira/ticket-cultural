import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { EventoResumoDto } from '@repo/utils';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class EventosDisponiveisService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/ingressos/eventos`;

  listar(): Observable<EventoResumoDto[]> {
    return this.http.get<EventoResumoDto[]>(`${this.url}/disponiveis`);
  }

  buscar(id: string): Observable<EventoResumoDto> {
    return this.http.get<EventoResumoDto>(`${this.url}/${id}`);
  }
}
