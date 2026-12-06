import type {
  ConsultaUsuariosInput,
  ListaUsuariosOutput,
  UsuarioResumoOutput,
} from '../dto/usuario-administrado.output';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';
import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';

export class ConsultarUsuariosUseCase {
  constructor(
    private readonly repositorio: UsuarioAdministracaoRepositorioPort,
  ) {}

  async verificarDuplicidade(
    campo: 'email' | 'cpf' | 'telefone',
    valor: string,
    atorId: number,
    alvoId: number | null,
  ): Promise<boolean> {
    const perfil = await this.repositorio.obterPerfil(atorId);
    if (!perfil || (perfil !== 2 && (alvoId !== atorId || campo === 'cpf'))) {
      throw new UsuarioAdministracaoError(
        'ADMINISTRADOR_OBRIGATORIO',
        'Acesso negado',
      );
    }
    const ignorarId = alvoId ?? 0;
    if (campo === 'email')
      return this.repositorio.emailExisteEmOutroUsuario(
        valor.trim().toLowerCase(),
        ignorarId,
      );
    if (campo === 'cpf')
      return this.repositorio.cpfExisteEmOutroUsuario(
        valor.replace(/\D/g, ''),
        ignorarId,
      );
    return this.repositorio.telefoneExisteEmOutroUsuario(
      valor.replace(/\D/g, ''),
      ignorarId,
    );
  }

  async listar(
    input: ConsultaUsuariosInput,
    atorId: number,
  ): Promise<ListaUsuariosOutput> {
    const perfil = await this.repositorio.obterPerfil(atorId);
    return this.repositorio.listar({ ...input, incluirCpf: perfil === 2 });
  }

  async buscar(id: number, atorId: number): Promise<UsuarioResumoOutput> {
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
