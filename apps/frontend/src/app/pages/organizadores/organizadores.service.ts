import { Injectable, signal } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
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
    if (this.mode() === 'desabilitados') {
      const page = state.page ?? 1;
      const limit = state.limit ?? 10;

      return this.http
        .get<OrganizadorDto[]>(`${this.baseUrl}/opcoes/desativados`)
        .pipe(
          map((organizadores) => {
            const filtered = organizadores.filter((organizador) =>
              (state.filters ?? []).every(({ field, operator, value }) => {
                if (value === undefined || value === null || value === '') {
                  return true;
                }

                const current = String(
                  organizador[field as keyof OrganizadorDto] ?? '',
                ).toLocaleLowerCase();
                const expected = String(value).toLocaleLowerCase();

                if (operator === 'eq') return current === expected;
                if (operator === 'like') return current.includes(expected);
                return true;
              }),
            );

            const sorted = [...filtered].sort((a, b) => {
              for (const sort of state.sorts ?? []) {
                const left = String(a[sort.field as keyof OrganizadorDto] ?? '');
                const right = String(b[sort.field as keyof OrganizadorDto] ?? '');
                const comparison = left.localeCompare(right, undefined, {
                  numeric: true,
                  sensitivity: 'base',
                });
                if (comparison !== 0) {
                  return sort.direction === 'ASC' ? comparison : -comparison;
                }
              }
              return 0;
            });

            const start = (page - 1) * limit;
            return {
              items: sorted.slice(start, start + limit),
              total: sorted.length,
              page,
              limit,
            };
          }),
        );
    }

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
    params = params.set('ativo__eq', 'true');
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
