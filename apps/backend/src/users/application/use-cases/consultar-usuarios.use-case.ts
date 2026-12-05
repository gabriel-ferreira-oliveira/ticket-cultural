import type {
  ConsultaUsuariosInput,
  ListaUsuariosOutput,
  UsuarioAdministradoOutput,
  UsuarioResumoOutput,
} from '../dto/usuario-administrado.output';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';
import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';

export class ConsultarUsuariosUseCase {
  constructor(
    private readonly repositorio: UsuarioAdministracaoRepositorioPort,
  ) {}

  listar(input: ConsultaUsuariosInput): Promise<ListaUsuariosOutput> {
    return this.repositorio.listar(input);
  }

  async buscar(
    id: number,
    atorId: number,
  ): Promise<UsuarioAdministradoOutput | UsuarioResumoOutput> {
    const usuario = await this.repositorio.buscarPorId(id);
    if (!usuario) {
      throw new UsuarioAdministracaoError(
        'USUARIO_NAO_ENCONTRADO',
        'Usuário não encontrado',
      );
    }
    if ((await this.repositorio.obterPerfil(atorId)) === 1 && atorId !== id) {
      return {
        id: usuario.id,
        nomeCompleto: usuario.nomeCompleto,
        email: usuario.email,
        telefone: usuario.telefone,
        perfil: usuario.perfil,
        ativo: usuario.ativo,
      };
    }
    return usuario;
  }
}
