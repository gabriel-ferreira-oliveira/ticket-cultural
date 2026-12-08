import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import {
  AlterarAssentoDto,
  AlterarBloqueioDto,
  AssentoDetalheDto,
  AssentoDto,
  BloqueioDto,
  CriarAssentoDto,
  CriarAssentosEmSequenciaDto,
  CriarBloqueioDto,
  DesbloquearAssentosDto,
  FiltroAssentosDto,
  FiltroBloqueiosDto,
  LayoutAssentoDto,
  MapaDoEventoDto,
  PageResult,
  PreviaSequenciaDto,
  PreviaSequenciaResposta,
} from '@repo/utils';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AssentosService {
  private readonly http = inject(HttpClient);
  private readonly assentosUrl = `${environment.apiUrl}/assentos`;
  private readonly bloqueiosUrl = `${environment.apiUrl}/bloqueios`;

  listar(filtro: FiltroAssentosDto = {}): Observable<PageResult<AssentoDto>> {
    return this.http.get<PageResult<AssentoDto>>(this.assentosUrl, {
      params: this.toParams(filtro),
    });
  }

  /**
   * Carrega o catálogo inteiro respeitando o limite de 100 itens por página
   * da API de assentos. Usado pelos mapas de emissão e troca de assento.
   */
  listarTodos(): Observable<AssentoDto[]> {
    const pagina = (page: number) => this.listar({ page, limit: 100 });

    return pagina(1).pipe(
      switchMap((primeira) => {
        const paginas = Math.ceil(primeira.total / 100);
        if (paginas <= 1) {
          return of(primeira.items);
        }

        const restantes = Array.from({ length: paginas - 1 }, (_, indice) =>
          pagina(indice + 2),
        );
        return forkJoin(restantes).pipe(
          map((resultados) => [
            ...primeira.items,
            ...resultados.flatMap((resultado) => resultado.items),
          ]),
        );
      }),
    );
  }

  detalhar(id: string): Observable<AssentoDetalheDto> {
    return this.http.get<AssentoDetalheDto>(`${this.assentosUrl}/${id}`);
  }

  criar(dto: CriarAssentoDto): Observable<AssentoDto> {
    return this.http.post<AssentoDto>(this.assentosUrl, dto);
  }

  alterar(id: string, dto: AlterarAssentoDto): Observable<AssentoDto> {
    return this.http.patch<AssentoDto>(`${this.assentosUrl}/${id}`, dto);
  }

  previsualizarSequencia(
    dto: PreviaSequenciaDto,
  ): Observable<PreviaSequenciaResposta> {
    return this.http.post<PreviaSequenciaResposta>(
      `${this.assentosUrl}/lotes/previa`,
      dto,
    );
  }

  criarSequencia(dto: CriarAssentosEmSequenciaDto): Observable<AssentoDto[]> {
    return this.http.post<AssentoDto[]>(`${this.assentosUrl}/lotes`, dto);
  }

  consultarLayout(): Observable<LayoutAssentoDto[]> {
    return this.http.get<LayoutAssentoDto[]>(`${this.assentosUrl}/layout`);
  }

  consultarMapa(eventoId: string): Observable<MapaDoEventoDto> {
    return this.http.get<MapaDoEventoDto>(
      `${environment.apiUrl}/eventos/${eventoId}/mapa`,
    );
  }

  consultarMapaDoEventoAtivo(eventoId: string): Observable<MapaDoEventoDto> {
    return this.http.get<MapaDoEventoDto>(
      `${environment.apiUrl}/evento-ativo/mapa`,
      { params: new HttpParams().set('eventoId', eventoId) },
    );
  }

  listarBloqueios(
    filtro: FiltroBloqueiosDto = {},
  ): Observable<PageResult<BloqueioDto>> {
    return this.http.get<PageResult<BloqueioDto>>(this.bloqueiosUrl, {
      params: this.toParams(filtro),
    });
  }

  detalharBloqueio(id: string): Observable<BloqueioDto> {
    return this.http.get<BloqueioDto>(`${this.bloqueiosUrl}/${id}`);
  }

  bloquear(dto: CriarBloqueioDto): Observable<BloqueioDto[]> {
    return this.http.post<BloqueioDto[]>(this.bloqueiosUrl, dto);
  }

  editarBloqueio(
    id: string,
    dto: AlterarBloqueioDto,
  ): Observable<BloqueioDto> {
    return this.http.patch<BloqueioDto>(`${this.bloqueiosUrl}/${id}`, dto);
  }

  desbloquear(dto: DesbloquearAssentosDto): Observable<BloqueioDto[]> {
    return this.http.post<BloqueioDto[]>(
      `${this.bloqueiosUrl}/desbloqueio`,
      dto,
    );
  }

  private toParams(filtro: object): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filtro)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      params = params.set(key, String(value));
    }
    return params;
  }
}
