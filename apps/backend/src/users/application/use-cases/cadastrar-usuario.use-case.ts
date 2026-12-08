import type { LogAuditoriaPort } from '../../../auditoria/application/ports/log-auditoria.port';
import type { GeradorHashSenhaPort } from '../../../auth/application/ports/gerador-hash-senha.port';
import { Usuario } from '../../domain/entities/usuario.domain';
import { UsuarioDomainError } from '../../domain/errors/usuario-domain.errors';
import {
  normalizarCpf,
  normalizarEmail,
  normalizarTelefone,
  validarSenhaForte,
} from '../../domain/validators/usuario.validators';
import type { CadastrarUsuarioInput } from '../dto/cadastrar-usuario.input';
import type { UsuarioCriadoOutput } from '../dto/usuario-criado.output';
import type { UsuarioRepositoryPort } from '../ports/usuario-repository.port';

export class CadastrarUsuarioUseCase {
  constructor(
    private readonly usuarioRepository: UsuarioRepositoryPort,
    private readonly geradorHash: GeradorHashSenhaPort,
    private readonly logAuditoria: LogAuditoriaPort,
  ) {}

  async executar(
    dados: CadastrarUsuarioInput,
    idAdmin: number,
  ): Promise<UsuarioCriadoOutput> {
    validarSenhaForte(dados.senha);

    const email = normalizarEmail(dados.email);
    const cpf = normalizarCpf(dados.cpf);
    const telefone = normalizarTelefone(dados.telefone);

    const [emailExiste, cpfExiste, telefoneExiste] = await Promise.all([
      this.usuarioRepository.emailExiste(email),
      this.usuarioRepository.cpfExiste(cpf),
      this.usuarioRepository.telefoneExiste(telefone),
    ]);

    if (emailExiste) {
      throw new UsuarioDomainError('EMAIL_DUPLICADO', 'E-mail já cadastrado');
    }
    if (cpfExiste) {
      throw new UsuarioDomainError('CPF_DUPLICADO', 'CPF já cadastrado');
    }
    if (telefoneExiste) {
      throw new UsuarioDomainError(
        'TELEFONE_DUPLICADO',
        'Telefone já cadastrado',
      );
    }

    const senhaHash = await this.geradorHash.gerar(dados.senha);
    const novoUsuario = new Usuario({
      id: null,
      nomeCompleto: dados.nomeCompleto,
      email,
      cpf,
      dataNascimento: dados.dataNascimento,
      telefone,
      cep: dados.cep,
      endereco: dados.endereco,
      bairro: dados.bairro,
      perfil: dados.perfil,
      ativo: true,
      exigeTrocaSenha: dados.perfil !== 2,
    });

    const usuarioSalvo = await this.usuarioRepository.salvar(
      novoUsuario,
      senhaHash,
    );
    const usuarioCriadoId = usuarioSalvo.obterId();

    if (usuarioCriadoId === null) {
      throw new UsuarioDomainError(
        'ID_INVALIDO',
        'O banco não retornou o ID do usuário criado',
      );
    }

    await this.logAuditoria.registrar({
      usuarioResponsavelId: idAdmin,
      entidade: 'USUARIO',
      entidadeId: usuarioCriadoId,
      acao: 'CREATE',
      campo: 'perfil',
      valorNovo: String(usuarioSalvo.obterPerfil()),
    });

    return {
      id: usuarioCriadoId,
      nomeCompleto: usuarioSalvo.obterNomeCompleto(),
      email: usuarioSalvo.obterEmail(),
      telefone: usuarioSalvo.obterTelefone(),
      perfil: usuarioSalvo.obterPerfil(),
      ativo: usuarioSalvo.estaAtivo(),
    };
  }
}
