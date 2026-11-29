import { NovoUsuario, UsuarioCadastrado } from '../../domain/usuario-cadastro';
import { CadastroUsuarioPort } from '../ports/cadastro-usuario.port';

export class CadastrarUsuario {
  constructor(private readonly cadastro: CadastroUsuarioPort) {}

  executar(dados: NovoUsuario): Promise<UsuarioCadastrado> {
    return this.cadastro.registrar(dados);
  }
}
