import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface DependenteDados {
  nomeCompleto: string;
  dataNascimento: string;
  grauParentesco: string;
  possuiDeficiencia?: boolean | null;
  tipoDeficienciaId?: number | null;
}
export interface Dependente extends Omit<DependenteDados, 'possuiDeficiencia'> {
  id: number;
  espectadorId: number;
  version: number;
  possuiDeficiencia?: boolean | null;
}
export interface TipoDeficiencia {
  id: number;
  descricao: string;
}
export interface DependenteResumo {
  id: number;
  nomeCompleto: string;
  grauParentesco: string;
  dataNascimento: string;
}
export interface EspectadorResumo {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  telefone: string;
  dataNascimento: string;
  bairro?: string;
  version: number;
  dependentes?: DependenteResumo[];
}
export interface EspectadorDetalhe {
  id: number;
  email: string;
  version: number;
  possuiDeficiencia?: boolean | null;
  idTipoDeficiencia?: number | null;
  pessoa: {
    nome: string;
    cpf: string;
    dataNascimento: string;
    telefone: string;
    cep: string;
    endereco: string;
    bairro: string;
    sexo: string | null;
  };
}
export interface EspectadorDados {
  nome: string;
  cpf: string;
  email: string;
  dataNascimento: string;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  sexo?: string;
  possuiDeficiencia?: boolean | null;
  tipoDeficienciaId?: number | null;
  dependentes?: DependenteDados[];
}
export interface PaginaEspectadores {
  dados: EspectadorResumo[];
  total: number;
  pagina: number;
  limite: number;
}

@Injectable({ providedIn: 'root' })
export class EspectadoresApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/espectadores`;
  listar(page: number, limit: number) {
    return this.http.get<PaginaEspectadores>(this.url, {
      params: new HttpParams().set('page', page).set('limit', limit),
    });
  }
  buscar(q: string, page: number, limit: number) {
    return this.http.get<PaginaEspectadores>(`${this.url}/busca`, {
      params: new HttpParams().set('q', q).set('page', page).set('limit', limit),
    });
  }
  detalhar(id: number) {
    return this.http.get<EspectadorDetalhe>(`${this.url}/${encodeURIComponent(id)}`);
  }
  criar(dados: EspectadorDados) {
    return this.http.post<EspectadorDetalhe>(this.url, dados);
  }
  atualizar(id: number, dados: Partial<EspectadorDados> & { version: number }) {
    return this.http.patch<EspectadorDetalhe>(`${this.url}/${encodeURIComponent(id)}`, dados);
  }
  desabilitar(id: number, version: number) {
    return this.http.delete<void>(`${this.url}/${encodeURIComponent(id)}`, {
      params: new HttpParams().set('version', version),
    });
  }
  listarDependentes(id: number) {
    return this.http.get<Dependente[]>(`${this.url}/${encodeURIComponent(id)}/dependentes`);
  }
  criarDependente(id: number, dados: DependenteDados) {
    return this.http.post<Dependente>(`${this.url}/${encodeURIComponent(id)}/dependentes`, dados);
  }
  atualizarDependente(
    id: number,
    depId: number,
    dados: Partial<DependenteDados> & { version: number },
  ) {
    return this.http.patch<Dependente>(
      `${this.url}/${encodeURIComponent(id)}/dependentes/${encodeURIComponent(depId)}`,
      dados,
    );
  }
  removerDependente(id: number, depId: number, version: number) {
    return this.http.delete<void>(
      `${this.url}/${encodeURIComponent(id)}/dependentes/${encodeURIComponent(depId)}`,
      { params: new HttpParams().set('version', version) },
    );
  }
  tiposDeficiencia() {
    return this.http.get<TipoDeficiencia[]>(`${environment.apiUrl}/tipos-deficiencia`);
  }
}
