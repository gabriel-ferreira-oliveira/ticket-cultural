import { AuthenticatedUser } from '../../../common/crud/crud.types';
import { OrganizadorConflitoVersaoError } from '../../domain/errors/organizador-conflito-versao.error';
import { OrganizadorNaoEncontradoError } from '../../domain/errors/organizador-nao-encontrado.error';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';
import { validarUnicidadeOrganizador } from './validar-unicidade-organizador';

export class ReativarOrganizadorUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar(
    id: string,
    version: number,
    usuario: AuthenticatedUser | null,
  ) {
    const existente = await this.organizadorRepositorio.buscarPorId(id, true);
    if (!existente) {
      throw new OrganizadorNaoEncontradoError();
    }
    if (existente.version !== version) {
      throw new OrganizadorConflitoVersaoError();
    }

    await validarUnicidadeOrganizador(
      this.organizadorRepositorio,
      existente,
      id,
    );
    const reativado = await this.organizadorRepositorio.reativar(
      id,
      version,
      usuario?.id ?? null,
    );
    if (!reativado) {
      throw new OrganizadorConflitoVersaoError();
    }
    return reativado;
  }
}
