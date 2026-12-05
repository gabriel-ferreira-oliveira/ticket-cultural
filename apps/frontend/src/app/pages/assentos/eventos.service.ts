import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface EventoResumo {
  id: string;
  nome: string;
  inicio: string;
}

/**
 * Adaptador temporário até o módulo de Eventos expor a listagem.
 * Enquanto não existir endpoint, a tela de assentos mostra o estado
 * "integração com Eventos pendente" e opera sem mapa/bloqueio por evento.
 */
@Injectable({
  providedIn: 'root',
})
export class EventosService {
  listarFuturos(): Observable<EventoResumo[]> {
    return of([]);
  }
}
