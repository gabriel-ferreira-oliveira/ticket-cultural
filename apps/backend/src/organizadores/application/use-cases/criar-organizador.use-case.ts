import { AuthenticatedUser } from '../../../common/crud/crud.types';
import { CreateOrganizadorDto } from '../../dto/organizador.dto';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';
import { validarUnicidadeOrganizador } from './validar-unicidade-organizador';

export class CriarOrganizadorUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar(
    input: CreateOrganizadorDto,
    usuario: AuthenticatedUser | null,
  ) {
    await validarUnicidadeOrganizador(this.organizadorRepositorio, input);
    return this.organizadorRepositorio.criar(input, usuario?.id ?? null);
  }
}
