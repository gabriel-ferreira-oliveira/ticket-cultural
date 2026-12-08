import type { LogAuditoriaPort } from '../../../auditoria/application/ports/log-auditoria.port';
import type { CachePermissoesUsuarioPort } from '../../../perfis/application/ports/cache-permissoes-usuario.port';
import { Usuario } from '../../domain/entities/usuario.domain';
import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';
import {
  normalizarCEP,
  normalizarCpf,
  normalizarEmail,
  normalizarTelefone,
} from '../../domain/validators/usuario.validators';
import type {
  AtualizarUsuarioInput,
  UsuarioAdministradoOutput,
} from '../dto/usuario-administrado.output';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';

export class AtualizarUsuarioUseCase {
  constructor(
    private readonly repositorio: UsuarioAdministracaoRepositorioPort,
    private readonly auditoria: LogAuditoriaPort,
    private readonly cache: CachePermissoesUsuarioPort,
  ) {}

  async executar(
    id: number,
    atorId: number,
    dados: AtualizarUsuarioInput,
  ): Promise<UsuarioAdministradoOutput> {
    const perfilAtor = await this.repositorio.obterPerfil(atorId);
    if (!perfilAtor) {
      throw new UsuarioAdministracaoError(
        'ADMINISTRADOR_OBRIGATORIO',
        'Perfil do usuário autenticado não encontrado',
      );
    }
    if (perfilAtor === 1 && atorId !== id) {
      throw new UsuarioAdministracaoError(
        'ADMINISTRADOR_OBRIGATORIO',
        'Funcionário só pode editar a própria conta',
      );
    }
    if (
      perfilAtor === 1 &&
      (dados.cpf !== undefined || dados.perfil !== undefined)
    ) {
      throw new UsuarioAdministracaoError(
        'CPF_PERFIL_RESTRITO',
        'Somente Administrador pode alterar CPF ou perfil',
      );
    }
    if (atorId === id && dados.perfil !== undefined) {
      throw new UsuarioAdministracaoError(
        'AUTOALTERACAO_PROIBIDA',
        'Você não pode alterar o próprio perfil',
      );
    }

    const atual = await this.repositorio.buscarPorId(id);
    if (!atual) {
      throw new UsuarioAdministracaoError(
        'USUARIO_NAO_ENCONTRADO',
        'Usuário não encontrado',
      );
    }

    const atualizado = {
      nomeCompleto: dados.nomeCompleto ?? atual.nomeCompleto,
      email: normalizarEmail(dados.email ?? atual.email),
      cpf: normalizarCpf(dados.cpf ?? atual.cpf),
      dataNascimento: new Date(dados.dataNascimento ?? atual.dataNascimento),
      telefone: normalizarTelefone(dados.telefone ?? atual.telefone),
      cep: normalizarCEP(dados.cep ?? atual.cep),
      endereco: dados.endereco ?? atual.endereco,
      bairro: dados.bairro ?? atual.bairro,
      perfil: dados.perfil ?? atual.perfil,
      ativo: true,
      exigeTrocaSenha: !atual.senhaTrocada,
    };
    new Usuario({ id, ...atualizado });

    const verificacoes = await Promise.all([
      atualizado.email !== atual.email &&
        this.repositorio.emailExisteEmOutroUsuario(atualizado.email, id),
      atualizado.cpf !== atual.cpf &&
        this.repositorio.cpfExisteEmOutroUsuario(atualizado.cpf, id),
      atualizado.telefone !== atual.telefone &&
        this.repositorio.telefoneExisteEmOutroUsuario(atualizado.telefone, id),
    ]);
    if (verificacoes[0]) {
      throw new UsuarioAdministracaoError(
        'EMAIL_DUPLICADO',
        'E-mail já cadastrado',
      );
    }
    if (verificacoes[1]) {
      throw new UsuarioAdministracaoError('CPF_DUPLICADO', 'CPF já cadastrado');
    }
    if (verificacoes[2]) {
      throw new UsuarioAdministracaoError(
        'TELEFONE_DUPLICADO',
        'Telefone já cadastrado',
      );
    }

    if (atual.perfil === 2 && atualizado.perfil === 1) {
      const administradoresAtivos =
        await this.repositorio.contarAdministradoresAtivos();
      if (administradoresAtivos <= 1) {
        throw new UsuarioAdministracaoError(
          'ULTIMO_ADMINISTRADOR',
          'O sistema precisa de pelo menos um Administrador ativo',
        );
      }
    }

    const dadosPersistidos: AtualizarUsuarioInput = {
      ...atualizado,
      dataNascimento: atualizado.dataNascimento.toISOString().slice(0, 10),
    };
    const resultado = await this.repositorio.atualizar(id, dadosPersistidos);
    await this.registrarAlteracoes(atorId, id, atual, resultado);
    this.cache.invalidarUsuario(id);
    return resultado;
  }

  private async registrarAlteracoes(
    atorId: number,
    id: number,
    anterior: UsuarioAdministradoOutput,
    novo: UsuarioAdministradoOutput,
  ): Promise<void> {
    const campos: Array<keyof UsuarioAdministradoOutput> = [
      'nomeCompleto',
      'email',
      'cpf',
      'dataNascimento',
      'telefone',
      'cep',
      'endereco',
      'bairro',
      'perfil',
    ];
    for (const campo of campos) {
      if (anterior[campo] === novo[campo]) continue;
      await this.auditoria.registrar({
        usuarioResponsavelId: atorId,
        entidade: 'USUARIO',
        entidadeId: id,
        acao:
          campo === 'cpf'
            ? 'CPF_CORRECTION'
            : campo === 'perfil'
              ? 'PROFILE_CHANGE'
              : 'UPDATE',
        campo,
        valorAnterior: String(anterior[campo]),
        valorNovo: String(novo[campo]),
      });
    }
  }
}
