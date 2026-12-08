import type { LogAcessoPort } from '../../../auditoria/application/ports/log-acesso.port';
import { ContaBloqueadaError } from '../../domain/errors/conta-bloqueada.error';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import {
  UsuarioAutenticado,
  UsuarioComSenha,
} from '../../domain/usuario-autenticavel';
import { ComparadorSenhaPort } from '../ports/comparador-senha.port';
import { UsuarioCredenciaisPort } from '../ports/usuario-credenciais.port';

export interface ContextoLogin {
  origem?: string | null;
  userAgent?: string | null;
}

export class ValidarCredenciais {
  constructor(
    private readonly usuarios: UsuarioCredenciaisPort,
    private readonly comparadorSenha: ComparadorSenhaPort,
    private readonly logAcesso: LogAcessoPort,
  ) {}

  async executar(
    email: string,
    senha: string,
    contexto: ContextoLogin = {},
  ): Promise<UsuarioAutenticado> {
    const usuario = await this.usuarios.buscarPorEmailComSenha(email);

    if (!usuario) {
      await this.registrar(email, 'LOGIN_FALHA', null, contexto);
      throw new CredenciaisInvalidasError();
    }

    if (
      usuario.bloqueadoAte &&
      usuario.bloqueadoAte.getTime() > Date.now()
    ) {
      await this.registrar(
        usuario.email,
        'LOGIN_BLOQUEADO',
        usuario.id,
        contexto,
      );
      throw new ContaBloqueadaError(usuario.bloqueadoAte);
    }

    const senhaConfere = await this.comparadorSenha.comparar(
      senha,
      usuario.senha,
    );

    if (!senhaConfere) {
      const resultado = await this.usuarios.registrarFalhaLogin(usuario.email);
      await this.registrar(
        usuario.email,
        'LOGIN_FALHA',
        usuario.id,
        contexto,
      );

      if (resultado?.bloqueadoAte) {
        await this.registrar(
          usuario.email,
          'LOGIN_BLOQUEADO',
          usuario.id,
          contexto,
        );
        throw new ContaBloqueadaError(resultado.bloqueadoAte);
      }

      throw new CredenciaisInvalidasError();
    }

    if (!usuario.ativo) {
      await this.registrar(
        usuario.email,
        'LOGIN_INATIVO',
        usuario.id,
        contexto,
      );
      throw new UsuarioInativoError();
    }

    await this.usuarios.limparFalhasLogin(usuario.id);
    await this.registrar(usuario.email, 'LOGIN_SUCESSO', usuario.id, contexto);

    return this.semSenha(usuario);
  }

  private semSenha(usuario: UsuarioComSenha): UsuarioAutenticado {
    const {
      senha: _senha,
      tentativasFalhas: _tentativasFalhas,
      bloqueadoAte: _bloqueadoAte,
      ...autenticado
    } = usuario;
    return autenticado;
  }

  private async registrar(
    email: string,
    evento:
      | 'LOGIN_SUCESSO'
      | 'LOGIN_FALHA'
      | 'LOGIN_BLOQUEADO'
      | 'LOGIN_INATIVO',
    usuarioId: number | null,
    contexto: ContextoLogin,
  ): Promise<void> {
    try {
      await this.logAcesso.registrarEvento({
        usuarioId,
        email,
        evento,
        origem: contexto.origem ?? null,
        userAgent: contexto.userAgent ?? null,
      });
    } catch {
      // Falha de auditoria não deve impedir a autenticação.
    }
  }
}
