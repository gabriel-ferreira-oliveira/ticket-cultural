import type { CachePermissoesUsuarioPort } from '../../../perfis/application/ports/cache-permissoes-usuario.port';
import type { LogAuditoriaPort } from '../../../auditoria/application/ports/log-auditoria.port';
import type { GeradorHashSenhaPort } from '../../../auth/application/ports/gerador-hash-senha.port';
import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';
import { validarSenhaForte } from '../../domain/validators/usuario.validators';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';

export const MENSAGEM_SENHA_TEMPORARIA =
  'Senha temporária definida com sucesso. O usuário deverá trocá-la no próximo login.';

export class RedefinirSenhaAdministrativa {
  constructor(
    private readonly repositorio: UsuarioAdministracaoRepositorioPort,
    private readonly geradorHash: GeradorHashSenhaPort,
    private readonly auditoria: LogAuditoriaPort,
    private readonly cache: CachePermissoesUsuarioPort,
  ) {}

  async executar(
    id: number,
    novaSenha: string,
    confirmarNovaSenha: string,
    atorId: number,
  ): Promise<{ message: string }> {
    await this.exigirAdministrador(atorId);

    if (novaSenha !== confirmarNovaSenha) {
      throw new UsuarioAdministracaoError(
        'SENHAS_NAO_COINCIDEM',
        'As senhas informadas não coincidem',
      );
    }

    validarSenhaForte(novaSenha);

    const usuario = await this.repositorio.buscarPorIdComSenha(id);
    if (!usuario) {
      throw new UsuarioAdministracaoError(
        'USUARIO_NAO_ENCONTRADO',
        'Usuário não encontrado',
      );
    }

    if (await this.geradorHash.comparar(novaSenha, usuario.senhaHash)) {
      throw new UsuarioAdministracaoError(
        'SENHA_ATUAL',
        'A nova senha deve ser diferente da senha atual',
      );
    }

    const senhaHash = await this.geradorHash.gerar(novaSenha);
    await this.repositorio.redefinirSenhaTemporaria(id, senhaHash);

    await this.auditoria.registrar({
      usuarioResponsavelId: atorId,
      entidade: 'USUARIO',
      entidadeId: id,
      acao: 'UPDATE',
      campo: 'senha',
      valorAnterior: null,
      valorNovo: 'senha temporária definida',
    });

    this.cache.invalidarUsuario(id);

    return { message: MENSAGEM_SENHA_TEMPORARIA };
  }

  private async exigirAdministrador(atorId: number): Promise<void> {
    if ((await this.repositorio.obterPerfil(atorId)) !== 2) {
      throw new UsuarioAdministracaoError(
        'ADMINISTRADOR_OBRIGATORIO',
        'Somente Administrador pode redefinir senhas',
      );
    }
  }
}
