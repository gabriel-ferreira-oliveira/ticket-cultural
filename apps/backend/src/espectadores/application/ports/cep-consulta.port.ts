export interface EnderecoPorCep {
  bairro: string;
}

export interface CepConsultaPort {
  consultar(cep: string): Promise<EnderecoPorCep>;
}
