import type { DeepPartial } from 'typeorm';
import type { Usuario } from '../../../domain/entities/usuario.domain';
import { Pessoa } from '../entities/pessoa.orm-entity';
import { FuncionarioOrmEntity } from '../entities/funcionario.orm-entity';
import { UsuarioOrmEntity } from '../entities/usuario.orm-entity';

export class UsuarioMapper {
  paraNovaPessoa(usuario: Usuario): DeepPartial<Pessoa> {
    return {
      nome: usuario.obterNomeCompleto(),
      dataNascimento: usuario.obterDataNascimento(),
      cpf: usuario.obterCpf(),
      telefone: usuario.obterTelefone(),
      cep: usuario.obterCep(),
      endereco: usuario.obterEndereco(),
      bairro: usuario.obterBairro(),
      sexo: null, // requer que Pessoa.sexo aceite null
    };
  }

  paraNovoFuncionario(pessoa: Pessoa): DeepPartial<FuncionarioOrmEntity> {
    return {
      idPessoa: pessoa.id,
      pessoa,
    };
  }

  paraNovoUsuario(
    usuario: Usuario,
    funcionario: FuncionarioOrmEntity,
    senhaHash: string,
  ): DeepPartial<UsuarioOrmEntity> {
    return {
      idFuncionario: funcionario.id,
      funcionario,
      senhaHash,
      idPerfil: usuario.obterPerfil(),
      email: usuario.obterEmail(),
      senhaTrocada: !usuario.exigeTrocaDeSenha(),
      senhaProvisoria: false,
      deletedAt: usuario.estaAtivo() ? null : new Date(),
      versaoToken: 0,
    };
  }
}
