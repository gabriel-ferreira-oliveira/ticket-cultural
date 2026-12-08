import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CriarDependenteRapidoDto,
  CriarEspectadorRapidoDto,
  DependenteResumoDto,
  EspectadorResumoDto,
} from '@repo/utils';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class EspectadoresDemoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/ingressos/demo/espectadores`;

  buscar(termo: string): Observable<EspectadorResumoDto[]> {
    const params = new HttpParams().set('termo', termo);
    return this.http.get<EspectadorResumoDto[]>(this.url, { params });
  }

  buscarPorId(id: number): Observable<EspectadorResumoDto> {
    return this.http.get<EspectadorResumoDto>(`${this.url}/${id}`);
  }

  criar(dto: CriarEspectadorRapidoDto): Observable<EspectadorResumoDto> {
    return this.http.post<EspectadorResumoDto>(this.url, dto);
  }

  adicionarDependente(
    espectadorId: number,
    dto: CriarDependenteRapidoDto,
  ): Observable<DependenteResumoDto> {
    return this.http.post<DependenteResumoDto>(
      `${this.url}/${espectadorId}/dependentes`,
      dto,
    );
  }
}
