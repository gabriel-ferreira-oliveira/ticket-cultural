import type { LogAuditoriaPort } from '../../../auditoria/application/ports/log-auditoria.port';
import { ErroAlteracaoPerfil } from '../../domain/errors/erro-alteracao-perfil';
import type { PerfilCodigo } from '../../domain/perfil-codigo';
import type { AlteracaoPerfilRepositorioPort } from '../ports/alteracao-perfil-repositorio.port';
import type { CachePermissoesUsuarioPort } from '../ports/cache-permissoes-usuario.port';

export interface AlterarPerfilUsuarioInput {
  usuarioResponsavelId: number;
  perfilResponsavel: PerfilCodigo;
  usuarioAlvoId: number;
  perfilNovo: PerfilCodigo;
}

export interface AlterarPerfilUsuarioOutput {
  usuarioId: number;
  perfilAnterior: PerfilCodigo;
  perfilNovo: PerfilCodigo;
  alterado: boolean;
}

export class AlterarPerfilUsuarioUseCase {
  constructor(
    private readonly repositorio: AlteracaoPerfilRepositorioPort,
    private readonly logAuditoria: LogAuditoriaPort,
    private readonly cache: CachePermissoesUsuarioPort,
  ) {}

  async executar(
    input: AlterarPerfilUsuarioInput,
  ): Promise<AlterarPerfilUsuarioOutput> {
    if (input.perfilResponsavel !== 2) {
      throw new ErroAlteracaoPerfil(
        'ADMINISTRADOR_OBRIGATORIO',
        'Somente Administrador pode alterar perfis',
      );
    }

    if (input.usuarioResponsavelId === input.usuarioAlvoId) {
      throw new ErroAlteracaoPerfil(
        'AUTOALTERACAO_PERFIL_PROIBIDA',
        'Você não pode alterar o próprio perfil',
      );
    }

    const perfilAnterior = await this.repositorio.buscarPerfilDoUsuarioAtivo(
      input.usuarioAlvoId,
    );
    if (perfilAnterior === null) {
      throw new ErroAlteracaoPerfil(
        'USUARIO_NAO_ENCONTRADO',
        'Usuário ativo não encontrado',
      );
    }

    if (perfilAnterior === input.perfilNovo) {
      return {
        usuarioId: input.usuarioAlvoId,
        perfilAnterior,
        perfilNovo: input.perfilNovo,
        alterado: false,
      };
    }

    if (perfilAnterior === 2 && input.perfilNovo === 1) {
      const administradoresAtivos =
        await this.repositorio.contarAdministradoresAtivos();
      if (administradoresAtivos <= 1) {
        throw new ErroAlteracaoPerfil(
          'ULTIMO_ADMINISTRADOR_ATIVO',
          'O sistema precisa de pelo menos um Administrador ativo',
        );
      }
    }

    await this.repositorio.atualizarPerfil(
      input.usuarioAlvoId,
      input.perfilNovo,
    );
    await this.logAuditoria.registrar({
      usuarioResponsavelId: input.usuarioResponsavelId,
      entidade: 'USUARIO',
      entidadeId: input.usuarioAlvoId,
      acao: 'PROFILE_CHANGE',
      campo: 'perfil',
      valorAnterior: String(perfilAnterior),
      valorNovo: String(input.perfilNovo),
    });
    this.cache.invalidarUsuario(input.usuarioAlvoId);

    return {
      usuarioId: input.usuarioAlvoId,
      perfilAnterior,
      perfilNovo: input.perfilNovo,
      alterado: true,
    };
  }
}
