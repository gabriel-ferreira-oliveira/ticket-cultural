import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';

export class ListarOrganizadoresAtivosUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar() {
    return this.organizadorRepositorio.listarAtivos();
  }
}
