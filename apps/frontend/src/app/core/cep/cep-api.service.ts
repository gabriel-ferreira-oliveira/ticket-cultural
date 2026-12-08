import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface EnderecoCep {
  endereco: string;
  bairro: string;
}

@Injectable({ providedIn: 'root' })
export class CepApiService {
  private readonly http = inject(HttpClient);

  consultar(cep: string) {
    return this.http.get<EnderecoCep>(`${environment.apiUrl}/cep/${encodeURIComponent(cep)}`);
  }

  consultarParaUsuario(cep: string) {
    return this.http.get<EnderecoCep>(`${environment.apiUrl}/cep/usuarios/${encodeURIComponent(cep)}`);
  }
}
