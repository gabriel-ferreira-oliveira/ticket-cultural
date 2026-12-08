import { Organizador } from '../../organizador.entity';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';

export class ListarOrganizadoresDesativadosUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  executar(): Promise<Organizador[]> {
    return this.organizadorRepositorio.listarDesativados();
  }
}