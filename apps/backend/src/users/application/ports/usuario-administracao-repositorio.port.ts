import type {
  AtualizarUsuarioInput,
  ConsultaUsuariosInput,
  ListaUsuariosOutput,
  UsuarioAdministradoOutput,
} from '../dto/usuario-administrado.output';
import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';

export interface UsuarioAdministracaoComSenha {
  id: number;
  email: string;
  senhaHash: string;
}

export interface UsuarioAdministracaoRepositorioPort {
  buscarPorId(
    id: number,
    incluirInativos?: boolean,
  ): Promise<UsuarioAdministradoOutput | null>;
  buscarPorIdComSenha(
    id: number,
  ): Promise<UsuarioAdministracaoComSenha | null>;
  redefinirSenhaTemporaria(id: number, senhaHash: string): Promise<void>;
  listar(input: ConsultaUsuariosInput): Promise<ListaUsuariosOutput>;
  obterPerfil(id: number): Promise<PerfilCodigo | null>;
  emailExisteEmOutroUsuario(email: string, ignorarId: number): Promise<boolean>;
  cpfExisteEmOutroUsuario(cpf: string, ignorarId: number): Promise<boolean>;
  telefoneExisteEmOutroUsuario(
    telefone: string,
    ignorarId: number,
  ): Promise<boolean>;
  atualizar(
    id: number,
    dados: AtualizarUsuarioInput,
  ): Promise<UsuarioAdministradoOutput>;
  contarAdministradoresAtivos(): Promise<number>;
  desativar(id: number): Promise<void>;
  ativar(id: number): Promise<UsuarioAdministradoOutput>;
}

export const USUARIO_ADMINISTRACAO_REPOSITORIO_PORT = Symbol(
  'USUARIO_ADMINISTRACAO_REPOSITORIO_PORT',
);
