import { normalizarCep } from '../domain/validators/espectador.validators';
import { CepConsultaPort } from './ports/cep-consulta.port';

export async function preencherBairro(
  cep: string,
  consulta: CepConsultaPort,
): Promise<string> {
  const endereco = await consulta.consultar(normalizarCep(cep));
  return endereco.bairro;
}
