import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import {
  UsuarioAutenticado,
  UsuarioComSenha,
} from '../../domain/usuario-autenticavel';
import { ComparadorSenhaPort } from '../ports/comparador-senha.port';
import { UsuarioCredenciaisPort } from '../ports/usuario-credenciais.port';

export class ValidarCredenciais {
  constructor(
    private readonly usuarios: UsuarioCredenciaisPort,
    private readonly comparadorSenha: ComparadorSenhaPort,
  ) {}

  async executar(email: string, senha: string): Promise<UsuarioAutenticado> {
    const usuario = await this.usuarios.buscarPorEmailComSenha(email);

    if (!usuario) {
      throw new CredenciaisInvalidasError();
    }

    const senhaConfere = await this.comparadorSenha.comparar(
      senha,
      usuario.senha,
    );
    if (!senhaConfere) {
      throw new CredenciaisInvalidasError();
    }

    if (!usuario.ativo) {
      throw new UsuarioInativoError();
    }

    return this.semSenha(usuario);
  }

  private semSenha(usuario: UsuarioComSenha): UsuarioAutenticado {
    const { senha: _senha, ...autenticado } = usuario;
    return autenticado;
  }
}
