import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';

export class VerificarOrganizadorAtivoUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar(id: string): Promise<boolean> {
    return this.organizadorRepositorio.estaAtivo(id);
  }
}
