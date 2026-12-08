import { AuthenticatedUser } from '../../../common/crud/crud.types';
import { OrganizadorConflitoVersaoError } from '../../domain/errors/organizador-conflito-versao.error';
import { OrganizadorNaoEncontradoError } from '../../domain/errors/organizador-nao-encontrado.error';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';

export class ExcluirOrganizadorUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar(
    id: string,
    version: number,
    usuario: AuthenticatedUser | null,
  ): Promise<void> {
    const existente = await this.organizadorRepositorio.buscarPorId(id);
    if (!existente) {
      throw new OrganizadorNaoEncontradoError();
    }
    if (existente.version !== version) {
      throw new OrganizadorConflitoVersaoError();
    }
    if (
      !(await this.organizadorRepositorio.excluir(
        id,
        version,
        usuario?.id ?? null,
      ))
    ) {
      throw new OrganizadorConflitoVersaoError();
    }
  }
}
