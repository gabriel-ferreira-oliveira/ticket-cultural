import { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';
import { UsuarioDomainError } from '../errors/usuario-domain.errors';
import {
  normalizarCEP,
  normalizarCpf,
  normalizarEmail,
  normalizarTelefone,
} from '../validators/usuario.validators';

export interface DadosUsuario {
  id: number | null;
  nomeCompleto: string;
  email: string;
  cpf: string;
  dataNascimento: Date;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  perfil: PerfilCodigo;
  ativo: boolean;
  exigeTrocaSenha: boolean;
}

export class Usuario {
  private id: number | null;
  private nomeCompleto: string;
  private email: string;
  private cpf: string;
  private dataNascimento: Date;
  private telefone: string;
  private cep: string;
  private endereco: string;
  private bairro: string;
  private perfil: PerfilCodigo;
  private ativo: boolean;
  private exigeTrocaSenha: boolean;

  constructor(dados: DadosUsuario) {
    if (!dados.nomeCompleto.trim()) {
      throw new UsuarioDomainError(
        'DADO_OBRIGATORIO',
        'Nome completo é obrigatório',
      );
    }

    if (!dados.endereco.trim()) {
      throw new UsuarioDomainError(
        'DADO_OBRIGATORIO',
        'Endereço é obrigatório',
      );
    }

    if (!dados.bairro.trim()) {
      throw new UsuarioDomainError('DADO_OBRIGATORIO', 'Bairro é obrigatório');
    }

    const dataHoje = new Date();
    dataHoje.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(dados.dataNascimento.getTime()) ||
      dados.dataNascimento >= dataHoje
    ) {
      throw new UsuarioDomainError(
        'DATA_NASCIMENTO_INVALIDA',
        'Data de nascimento inválida',
      );
    }

    if (!(dados.perfil === 1 || dados.perfil === 2)) {
      throw new UsuarioDomainError('PERFIL_INVALIDO', 'Perfil inválido');
    }

    this.id = dados.id;
    this.nomeCompleto = dados.nomeCompleto.trim();
    this.email = normalizarEmail(dados.email);
    this.cpf = normalizarCpf(dados.cpf);
    this.dataNascimento = new Date(dados.dataNascimento.getTime());
    this.telefone = normalizarTelefone(dados.telefone);
    this.cep = normalizarCEP(dados.cep);
    this.endereco = dados.endereco.trim();
    this.bairro = dados.bairro.trim();
    this.perfil = dados.perfil;
    this.ativo = dados.ativo;
    this.exigeTrocaSenha = dados.exigeTrocaSenha;
  }

  public obterId(): number | null {
    return this.id;
  }

  public obterNomeCompleto(): string {
    return this.nomeCompleto;
  }

  public obterEmail(): string {
    return this.email;
  }

  public obterCpf(): string {
    return this.cpf;
  }

  public obterDataNascimento(): Date {
    return new Date(this.dataNascimento.getTime());
  }

  public obterTelefone(): string {
    return this.telefone;
  }

  public obterCep(): string {
    return this.cep;
  }

  public obterEndereco(): string {
    return this.endereco;
  }

  public obterBairro(): string {
    return this.bairro;
  }

  public obterPerfil(): PerfilCodigo {
    return this.perfil;
  }

  public estaAtivo(): boolean {
    return this.ativo;
  }

  public exigeTrocaDeSenha(): boolean {
    return this.exigeTrocaSenha;
  }

  public atribuirIdGerado(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new UsuarioDomainError(
        'ID_INVALIDO',
        'O ID deve ser um inteiro positivo',
      );
    }

    if (this.id !== null) {
      throw new UsuarioDomainError(
        'ID_INVALIDO',
        'O ID do usuário já foi definido',
      );
    }

    this.id = id;
  }
}
