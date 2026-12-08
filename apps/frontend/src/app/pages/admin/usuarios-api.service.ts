import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export type PerfilUsuario = 1 | 2;
export const USUARIOS_POR_PAGINA = 10;
export interface UsuarioResumo {
  id: number;
  nomeCompleto: string;
  email: string;
  telefone: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  cpf?: string;
}
export interface DadosUsuario {
  nomeCompleto: string;
  email: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  perfil: PerfilUsuario;
}
export type UsuarioDetalhe = UsuarioResumo & DadosUsuario;
export interface ListaUsuarios {
  dados: UsuarioResumo[];
  total: number;
  pagina: number;
  limite: number;
}

@Injectable({ providedIn: 'root' })
export class UsuariosApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;
  listar(pagina: number, busca: string, ativo: boolean, limite = USUARIOS_POR_PAGINA) {
    const params = new HttpParams()
      .set('page', pagina)
      .set('limit', limite)
      .set('search', busca)
      .set('ativo', ativo);
    return this.http.get<ListaUsuarios>(this.url, { params });
  }
  buscar(id: number) {
    return this.http.get<UsuarioDetalhe | UsuarioResumo>(`${this.url}/${id}`);
  }
  verificarDuplicidade(
    campo: 'email' | 'cpf' | 'telefone',
    valor: string,
    usuarioId: number | null,
  ) {
    return this.http.post<{ duplicado: boolean }>(`${this.url}/verificar-duplicidade`, {
      campo,
      valor,
      usuarioId,
    });
  }
  criar(dados: DadosUsuario & { senha: string }) {
    return this.http.post<UsuarioResumo>(this.url, dados);
  }
  atualizar(id: number, dados: Partial<DadosUsuario>) {
    return this.http.patch<UsuarioDetalhe>(`${this.url}/${id}`, dados);
  }
  desativar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  ativar(id: number) {
    return this.http.patch<UsuarioDetalhe>(`${this.url}/${id}/activate`, {});
  }
  redefinirSenha(
    id: number,
    novaSenha: string,
    confirmarNovaSenha: string,
  ) {
    return this.http.post<{ message: string }>(
      `${this.url}/${id}/reset-password`,
      { novaSenha, confirmarNovaSenha },
    );
  }
}
