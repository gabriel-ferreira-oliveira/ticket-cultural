import { NovoUsuario, UsuarioCadastrado } from '../../domain/usuario-cadastro';

export interface CadastroUsuarioPort {
  registrar(dados: NovoUsuario): Promise<UsuarioCadastrado>;
}

export const CADASTRO_USUARIO_PORT = Symbol('CADASTRO_USUARIO_PORT');
