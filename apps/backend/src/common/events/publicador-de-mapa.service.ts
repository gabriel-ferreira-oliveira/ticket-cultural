import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

/**
 * Avisa as telas públicas de que a disponibilidade do mapa mudou.
 *
 * O evento não carrega dados: quem consome consulta o mapa atual. Isso evita
 * acoplar o módulo de assentos aos detalhes do SSE.
 */
@Injectable()
export class PublicadorDeMapa {
  private readonly atualizacoes = new Subject<void>();

  readonly atualizacoes$: Observable<void> = this.atualizacoes.asObservable();

  publicar(): void {
    this.atualizacoes.next();
  }
}
