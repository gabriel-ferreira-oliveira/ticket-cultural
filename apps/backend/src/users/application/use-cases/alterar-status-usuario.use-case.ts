import type { LogAuditoriaPort } from '../../../auditoria/application/ports/log-auditoria.port';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';
import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';
import type { CachePermissoesUsuarioPort } from '../../../perfis/application/ports/cache-permissoes-usuario.port';

export class AlterarStatusUsuarioUseCase {
  constructor(
    private readonly repositorio: UsuarioAdministracaoRepositorioPort,
    private readonly auditoria: LogAuditoriaPort,
    private readonly cache: CachePermissoesUsuarioPort,
  ) {}

  async desativar(id: number, atorId: number): Promise<void> {
    await this.exigirAdministrador(atorId);
    if (id === atorId) {
      throw new UsuarioAdministracaoError(
        'AUTOALTERACAO_PROIBIDA',
        'Você não pode desativar a própria conta',
      );
    }
    const usuario = await this.repositorio.buscarPorId(id);
    if (!usuario) this.naoEncontrado();
    if (
      usuario.perfil === 2 &&
      (await this.repositorio.contarAdministradoresAtivos()) <= 1
    ) {
      throw new UsuarioAdministracaoError(
        'ULTIMO_ADMINISTRADOR',
        'O sistema precisa de pelo menos um Administrador ativo',
      );
    }
    await this.repositorio.desativar(id);
    await this.auditoria.registrar({
      usuarioResponsavelId: atorId,
      entidade: 'USUARIO',
      entidadeId: id,
      acao: 'SOFT_DELETE',
    });
    this.cache.invalidarUsuario(id);
  }

  async ativar(id: number, atorId: number) {
    await this.exigirAdministrador(atorId);
    const usuario = await this.repositorio.buscarPorId(id, true);
    if (!usuario) this.naoEncontrado();
    if (usuario.ativo) return usuario;
    const ativado = await this.repositorio.ativar(id);
    await this.auditoria.registrar({
      usuarioResponsavelId: atorId,
      entidade: 'USUARIO',
      entidadeId: id,
      acao: 'UPDATE',
      campo: 'ativo',
      valorAnterior: 'false',
      valorNovo: 'true',
    });
    this.cache.invalidarUsuario(id);
    return ativado;
  }

  private async exigirAdministrador(atorId: number): Promise<void> {
    if ((await this.repositorio.obterPerfil(atorId)) !== 2) {
      throw new UsuarioAdministracaoError(
        'ADMINISTRADOR_OBRIGATORIO',
        'Somente Administrador pode alterar o status de usuários',
      );
    }
  }

  private naoEncontrado(): never {
    throw new UsuarioAdministracaoError(
      'USUARIO_NAO_ENCONTRADO',
      'Usuário não encontrado',
    );
  }
}
