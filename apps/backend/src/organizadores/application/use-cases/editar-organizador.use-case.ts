import { AuthenticatedUser } from '../../../common/crud/crud.types';
import { UpdateOrganizadorDto } from '../../dto/organizador.dto';
import { OrganizadorConflitoVersaoError } from '../../domain/errors/organizador-conflito-versao.error';
import { OrganizadorNaoEncontradoError } from '../../domain/errors/organizador-nao-encontrado.error';
import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';
import { validarUnicidadeOrganizador } from './validar-unicidade-organizador';

export class EditarOrganizadorUseCase {
  constructor(
    private readonly organizadorRepositorio: OrganizadorRepositorioPort,
  ) {}

  async executar(
    id: string,
    input: UpdateOrganizadorDto,
    usuario: AuthenticatedUser | null,
  ) {
    const existente = await this.organizadorRepositorio.buscarPorId(id);
    if (!existente) {
      throw new OrganizadorNaoEncontradoError(
        'Registro não encontrado',
        'RESOURCE_NOT_FOUND',
      );
    }
    if (existente.version !== input.version) {
      throw new OrganizadorConflitoVersaoError();
    }

    await validarUnicidadeOrganizador(this.organizadorRepositorio, input, id);
    const { version, ...dados } = input;
    const atualizado = await this.organizadorRepositorio.editar(
      id,
      version,
      dados,
      usuario?.id ?? null,
    );
    if (!atualizado) {
      throw new OrganizadorConflitoVersaoError();
    }
    return atualizado;
  }
}
