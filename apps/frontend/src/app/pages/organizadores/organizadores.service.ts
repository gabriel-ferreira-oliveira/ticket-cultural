import { Injectable, signal } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OrganizadorDto } from '@repo/utils';
import { GenericCrudService, CrudQueryState } from '../../core/crud/generic-crud.service';
import { PageResult } from '@repo/utils';

@Injectable({ providedIn: 'root' })
export class OrganizadoresService extends GenericCrudService<
  OrganizadorDto
> {
  readonly mode = signal<'ativos' | 'desabilitados'>('ativos');

  constructor() {
    super('organizadores');
  }

  override findAll(
    state: Partial<CrudQueryState> = {},
  ): Observable<PageResult<OrganizadorDto>> {
    let params = new HttpParams();
    if (state.page !== undefined) params = params.set('page', String(state.page));
    if (state.limit !== undefined) params = params.set('limit', String(state.limit));
    if (state.sorts?.length) {
      params = params.set(
        'sort',
        state.sorts.map((item) => `${item.field}:${item.direction}`).join(','),
      );
    }
    for (const filter of state.filters ?? []) {
      if (filter.value === undefined || filter.value === null || filter.value === '') continue;
      params = params.set(
        `${filter.field}__${filter.operator}`,
        Array.isArray(filter.value)
          ? filter.value.map((value) => String(value)).join(',')
          : String(filter.value),
      );
    }
    params = params.set(
      'status',
      this.mode() === 'desabilitados' ? 'desabilitados' : 'ativos',
    );
    return this.http.get<PageResult<OrganizadorDto>>(this.baseUrl, { params });
  }

  reativar(id: string, version: number): Observable<OrganizadorDto> {
    return this.http.patch<OrganizadorDto>(
      `${this.baseUrl}/${id}/reativar`,
      null,
      { params: new HttpParams().set('version', String(version)) },
    );
  }
}

export interface OrganizadorCriacao {
  nome: string;
  sigla: string;
  contato: string;
  email: string;
}

export interface OrganizadorAtualizacao extends Partial<OrganizadorCriacao> {
  version: number;
}
