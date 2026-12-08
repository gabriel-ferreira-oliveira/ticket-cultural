import { CreateOrganizadorDto } from '../../dto/organizador.dto';
import { OrganizadorCampoDuplicadoError } from '../../domain/errors/organizador-campo-duplicado.error';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';

export async function validarUnicidadeOrganizador(
  repositorio: OrganizadorRepositorioPort,
  input: Partial<CreateOrganizadorDto>,
  excluirId?: string,
): Promise<void> {
  const campos = [
    ['nome', input.nome],
    ['sigla', input.sigla],
    ['email', input.email?.toLowerCase()],
  ] as const;

  for (const [campo, valor] of campos) {
    if (
      valor?.trim() &&
      (await repositorio.existeCampoUnico(campo, valor, excluirId))
    ) {
      throw new OrganizadorCampoDuplicadoError(campo);
    }
  }
}
