import { Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CancelarIngressoDto,
  ComprovanteIngressoDto,
  EmitirIngressoDto,
  IngressoDto,
  ReimprimirIngressoDto,
  TrocarAssentoDto,
} from '@repo/utils';
import { GenericCrudService } from '../../core/crud/generic-crud.service';

@Injectable({
  providedIn: 'root',
})
export class IngressosService extends GenericCrudService<
  IngressoDto,
  EmitirIngressoDto
> {
  constructor() {
    super('ingressos');
  }

  emitir(dto: EmitirIngressoDto): Observable<IngressoDto> {
    return this.create(dto);
  }

  reimprimir(
    id: string,
    dto: ReimprimirIngressoDto,
  ): Observable<ComprovanteIngressoDto> {
    return this.http.post<ComprovanteIngressoDto>(
      `${this.baseUrl}/${id}/reimprimir`,
      dto,
    );
  }

  cancelar(
    id: string,
    dto: CancelarIngressoDto,
  ): Observable<IngressoDto> {
    return this.http.post<IngressoDto>(
      `${this.baseUrl}/${id}/cancelar`,
      dto,
    );
  }

  trocar(id: string, dto: TrocarAssentoDto): Observable<IngressoDto> {
    return this.http.post<IngressoDto>(
      `${this.baseUrl}/${id}/trocar-assento`,
      dto,
    );
  }

  comprovante(id: string): Observable<ComprovanteIngressoDto> {
    return this.http.get<ComprovanteIngressoDto>(
      `${this.baseUrl}/${id}/comprovante`,
    );
  }
}
